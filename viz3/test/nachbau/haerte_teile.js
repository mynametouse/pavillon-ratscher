// v25-haerte: the parts of „alles einmal benutzen“ (HAERTE.lauf(part, slice, minutes)) – inside the page like haerte_seite.js, on the model without a
// browser (haerte.mjs) as in a real one (v25_haerte.py)
(() => {
  const H = window.HAERTE,
    TEILE = {
      // every card of every shelf: set, dragged, turned, every button of its properties, deleted, undone, done again
      async karten({ wahl, zeile, reicht }) {
        const L = await H.regale(),
          O = H.plaetze(6);
        zeile(L.length + ' Karten; freie Plätze ' + JSON.stringify(O));
        if (!O.length) throw new Error('kein freier Platz im Garten gefunden');
        const kurz = /:kurz\b/.test(wahl),
          um = /:um\b/.test(wahl);
        wahl = wahl.replace(/:(kurz|um)\b/g, '');
        let M = L;
        if (/^typ=/.test(wahl)) {
          const W = wahl.slice(4).toLowerCase().split(',');
          M = L.filter(e => W.some(w => [e.fach, e.ort, e.gruppe, e.name].join(' ').toLowerCase().includes(w)));
        } else {
          // one of every group first, then the next of every group …: what the time does not reach is not all of one kind
          const [i, n] = wahl.split('/').map(Number),
            G = new Map();
          for (const e of L) {
            const k = [e.fach, e.ort, e.gruppe].join('/');
            G.set(k, [...(G.get(k) || []), e]);
          }
          const V = [];
          for (let k = 0; V.length < L.length; k++) for (const g of G.values()) if (g[k]) V.push(g[k]);
          M = V.filter((e, k) => k % n === i - 1);
        }
        // the last first: what the time did not reach before
        if (um) M.reverse();
        let Z0 = H.zaehl(),
          W0 = H.wovon(),
          k = 0;
        for (const e of M) {
          // (what is kept to be quick – figures, tools, pictures – is there after the first cards: from then on nothing may grow)
          if (k === 40) {
            await H.neuAnfang();
            [Z0, W0] = [H.zaehl(), H.wovon()];
          }
          if (!reicht()) {
            zeile(`Zeit um: ${k} von ${M.length} Karten`);
            break;
          }
          const t = Date.now(),
            f = H.funde.length,
            n = H.n;
          let K = null;
          try {
            K = await H.karte(e, O[k % O.length], { max: kurz ? 0 : 90 });
          } catch (er) {
            // (the program failed under one card: said, and on to the next one)
            H.fund('Karte bricht ab', e.name, String((er && er.stack) || er).slice(0, 600));
            await H.neuAnfang().catch(() => 0);
          }
          k++;
          zeile(
            `${k}/${M.length} ${[e.fach, e.ort, e.gruppe, e.name].filter(Boolean).join(' / ')} · ${K ? K.art + (K.gesetzt != null ? ' · gesetzt ' + K.gesetzt : '') + (K.zug ? ' · Ziehen: ' + K.zug : '') + (K.dreh ? ' · Drehen: ' + K.dreh : '') : ''} · ${H.n - n} Handlungen · ${Math.round((Date.now() - t) / 100) / 10} s${H.funde.length > f ? ' · FUNDE ' + (H.funde.length - f) : ''}`
          );
        }
        await H.neuAnfang();
        const Z1 = H.zaehl();
        zeile(waechst(W0, H.wovon()));
        zeile('lebt vorher  ' + JSON.stringify(Z0) + '\nlebt nachher ' + JSON.stringify(Z1));
        return { karten: k, vonAllen: M.length, vorher: Z0, nachher: Z1 };
      },
    };

  // what has grown since, by where it hangs
  const waechst = (W0, W1) =>
    'dazugekommen: ' +
    (Object.entries(W1)
      .map(([k, v]) => [k, v - (W0[k] || 0)])
      .filter(e => e[1] > 5)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 16)
      .map(e => e.join(' +'))
      .join(' · ') || 'nichts');
  // ---------------------------------------------------------------- chance, the same every time (mulberry32) ----------------------------------------------------------------
  function wuerfel(saat) {
    let a = saat >>> 0;
    const f = () => {
      a = (a + 0x6d2b79f5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
    return {
      f,
      i: n => Math.floor(f() * n),
      aus: L => L[Math.floor(f() * L.length)],
      zw: (x, y) => x + (y - x) * f(),
      // [weight, value] …
      gew: L => {
        let x = f() * L.reduce((s, e) => s + e[0], 0);
        for (const [w, v] of L) if ((x -= w) < 0) return v;
        return L[L.length - 1][1];
      },
    };
  }

  // fifteen minutes of an impatient person: any card, any button, any key, anywhere – chance with a fixed beginning, every act in the log
  TEILE.zufall = async ({ wahl, zeile, reicht }) => {
    const saat = +String(wahl).replace(/\D/g, '') || 1,
      R = wuerfel(saat * 7919),
      L = (await H.regale()).filter(e => e.fach !== 'gaerten' || R.f() < 0.5),
      O = H.plaetze(8, 'gartenbank'),
      S = GPLAN.site(),
      bd = S.boundary,
      [x0, x1] = [Math.min(...bd.map(p => p[0])), Math.max(...bd.map(p => p[0]))],
      [y0, y1] = [Math.min(...bd.map(p => p[1])), Math.max(...bd.map(p => p[1]))],
      // mostly a free place, sometimes just anywhere: on a house, over the boundary
      ort = () =>
        R.f() < 0.6
          ? R.aus(O)
              .slice(0, 2)
              .map(v => v + R.zw(-2.5, 2.5))
          : [R.zw(x0 - 3, x1 + 3), R.zw(y0 - 3, y1 + 3)],
      // a point of the picture, kept inside it
      bild = p => [Math.max(4, Math.min(1276, p[0])), Math.max(4, Math.min(626, p[1]))],
      ding = () => (GBAU.state.items.length ? R.aus(GBAU.state.items) : null),
      st = () => GG.ansichtNow(),
      knopfIn = w => {
        const B = H.schalterVon(w).filter(
          e =>
            H.sichtbar(e) &&
            !/drucken|herunterladen|datei|beenden|hauptmen/i.test((e.textContent || '') + (e.title || '')) &&
            e.dataset.gg !== 'menu'
        );
        return B.length ? R.aus(B) : null;
      },
      zaehler = {};
    const TUN = {
      async karte() {
        const e = R.aus(L),
          c = await H.karteVon(e);
        if (!c) return;
        H.tu('Karte ' + [e.fach, e.ort, e.gruppe, e.name].filter(Boolean).join(' / '));
        const vor = H.stand();
        c.click();
        await H.ruhe(1);
        if (e.fach === 'gaerten') await H.gartenDa(vor);
        if (GG.armiert && R.f() < 0.85) return TUN.setzen();
      },
      async setzen() {
        const n = 1 + R.i(3);
        for (let i = 0; i < n; i++) {
          const o = ort();
          H.tu(`Klick in den Garten ${o.map(v => v.toFixed(1)).join(' / ')} (${st()})`);
          H.klickBild(bild(H.pix(...o)));
          await H.ruhe(1);
        }
      },
      async klickDing() {
        const it = ding();
        if (!it) return TUN.karte();
        H.tu(`Klick auf ${it.typ} ${it.id}`);
        H.klickBild(bild(H.pix(it.x, it.y)));
        await H.ruhe(1);
      },
      async ziehDing() {
        const it = ding();
        if (!it) return TUN.karte();
        const o = R.f() < 0.7 ? [it.x + R.zw(-5, 5), it.y + R.zw(-5, 5)] : ort();
        H.tu(`${it.typ} ${it.id} ziehen nach ${o.map(v => v.toFixed(1)).join(' / ')}`);
        await H.zieh(bild(H.pix(it.x, it.y)), bild(H.pix(...o)), 3 + R.i(4));
      },
      async waehle() {
        const it = ding();
        if (!it) return TUN.karte();
        H.tu(`wählen ${it.typ} ${it.id}`);
        GG.waehle('bau', it.id);
        await H.ruhe(1);
      },
      async eig() {
        if (!GG.sel) await TUN.waehle();
        const e = knopfIn(H.q('#ggeig'));
        if (!e) return;
        if (e.localName === 'input') {
          const lo = parseFloat(e.getAttribute('min')) || 0,
            hi = parseFloat(e.getAttribute('max')) || 10,
            v = R.aus([
              R.zw(lo, hi).toFixed(2),
              String(R.zw(lo, hi).toFixed(1)).replace('.', ','),
              lo,
              hi,
              hi + 3,
              -1,
              '',
              '0',
            ]);
          H.tu(`${H.name(e)} = ${v}`);
          e.value = v;
          for (const t of ['input', 'change']) e.dispatchEvent(new Event(t, { bubbles: true }));
        } else {
          H.tu('Knopf ' + H.name(e));
          e.click();
        }
        await H.ruhe(1);
      },
      async leiste() {
        const e = knopfIn(
          H.q(
            R.gew([
              [4, '#ggtop'],
              [3, '#gghebel'],
              [2, '#ggwerk'],
              [3, '#ggbib'],
            ])
          )
        );
        if (!e) return;
        H.tu('Knopf ' + H.name(e));
        e.click();
        await H.ruhe(1);
        await H.lande();
      },
      async offenes() {
        const W = [...H.fensterDa(), ...(GG.fenster ? [H.q('#ggpop')] : [])];
        if (!W.length) return TUN.leiste();
        const e = knopfIn(R.aus(W));
        if (!e) return;
        H.tu('Fenster: ' + H.name(e));
        if (e.localName === 'input' && /number|range/.test(e.type)) {
          e.value = R.f() < 0.5 ? e.getAttribute('min') : e.getAttribute('max');
          for (const t of ['input', 'change']) e.dispatchEvent(new Event(t, { bubbles: true }));
        } else e.click();
        await H.ruhe(1);
        await H.lande();
      },
      async taste() {
        const [k, o] = R.aus([
          ['r'],
          ['R', { shiftKey: true }],
          ['Delete'],
          ['Backspace'],
          ['Escape'],
          ['Escape'],
          ['Tab'],
          ['Tab', { shiftKey: true }],
          ['Enter'],
          ['b'],
          ['m'],
          ['v'],
          ['q'],
          ['e'],
          ['?'],
          ['g'],
          ['ArrowLeft'],
          ['ArrowUp', { shiftKey: true }],
          ['1'],
          ['4'],
          ['8'],
          [' '],
          ['w'],
          ['c'],
          ['z', { ctrlKey: true }],
          ['z', { ctrlKey: true }],
          ['y', { ctrlKey: true }],
          ['d', { ctrlKey: true }],
          ['z', { ctrlKey: true, shiftKey: true }],
          ['Alt'],
          ['F1'],
        ]);
        H.tu('Taste ' + (o && o.ctrlKey ? 'Strg+' : '') + (o && o.shiftKey ? 'Umschalt+' : '') + k);
        H.taste(k, o);
        await H.ruhe(1);
        await H.lande();
        if (HUD.open) {
          H.taste('Escape');
          await H.ruhe(1);
          if (HUD.open) H.fund('Menü geht mit Esc nicht zu', 'nach Taste ' + k);
          HUD.setMenu(false);
        }
      },
      async rad() {
        const d = R.aus([120, -120, 360, -360]);
        H.tu('Mausrad ' + d);
        H.q('#stage canvas').dispatchEvent(
          new WheelEvent('wheel', {
            bubbles: true,
            cancelable: true,
            deltaY: d,
            deltaMode: 0,
            clientX: 640,
            clientY: 300,
            shiftKey: R.f() < 0.3,
          })
        );
        await H.ruhe(1);
      },
      async pflanze() {
        const e = R.aus(L.filter(q => q.fach === 'pflanzen'));
        const c = await H.karteVon(e);
        if (!c) return;
        H.tu('Pflanze ' + e.name);
        c.click();
        await H.ruhe(1);
        await TUN.setzen();
      },
      async suche() {
        const w = R.aus(['laube', 'rose', 'xyz', 'bank', '<b>', 'ä', 'solar', '"', '   ', 'apfel']);
        H.tu('Suche ' + w);
        const i = H.q('#ggbib input');
        i.focus();
        i.value = w;
        i.dispatchEvent(new Event('input', { bubbles: true }));
        await H.ruhe(1);
        if (R.f() < 0.5)
          i.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }));
        await H.ruhe(1);
        i.value = '';
        i.dispatchEvent(new Event('input', { bubbles: true }));
        i.blur();
        await H.ruhe(1);
      },
      async gehen() {
        if (st() !== 'fuss') return;
        const [f, t, n] = [R.zw(-1, 1), R.zw(-1, 1), 4 + R.i(20)];
        H.tu(`gehen ${n} Schritte`);
        for (let i = 0; i < n; i++) GAME.step(0.05, f, t * 0.3, 0);
        await H.ruhe(1);
      },
      async heute() {
        const e = R.aus(L.filter(q => q.fach === 'heute'));
        const c = await H.karteVon(e);
        if (!c) return;
        H.tu('Heute: ' + e.name);
        c.click();
        await H.ruhe(1);
        await TUN.eig();
      },
    };
    const G = [
      [16, 'karte'],
      [8, 'setzen'],
      [8, 'klickDing'],
      [10, 'ziehDing'],
      [6, 'waehle'],
      [22, 'eig'],
      [9, 'leiste'],
      [9, 'offenes'],
      [18, 'taste'],
      [3, 'rad'],
      [6, 'pflanze'],
      [2, 'suche'],
      [5, 'gehen'],
      [4, 'heute'],
    ];
    let Z0 = H.zaehl(),
      W0 = H.wovon(),
      n = 0,
      zuletzt = Date.now();
    while (reicht()) {
      const a = R.gew(G),
        vor = H.stand();
      zaehler[a] = (zaehler[a] || 0) + 1;
      n++;
      try {
        await TUN[a]();
      } catch (e) {
        H.fund('Der Test selbst ist gestolpert', a + ' ' + String(e.stack || e).slice(0, 500));
      }
      H.pruefe('Zufall ' + saat + ', Schritt ' + n + ' (' + a + ')');
      if (H.bild && n % H.bild === 0) GAME.shot(); // (a real browser: what stands is drawn now and then)
      if (!GG.on) {
        H.fund('Der Planer ist aus', 'Schritt ' + n);
        await H.neuAnfang();
      }
      // now and then one step back and forth: the plan is what it was
      // (not while a ready garden is being laid out: it comes when it is worked out, as a draft of its own, and begins the history anew)
      if (
        n % 6 === 0 &&
        H.stand() !== vor &&
        !GBAU.geprobt && // (while a proposal is looked at, gg/gg_vor.js, another set of things stands there: „Rückgängig“ ends the looking, „Wiederholen“ does not begin it again)
        H.q('#ggtop [data-gg=undo]') &&
        !H.q('#ggtop [data-gg=undo]').disabled &&
        !(window.GGFERTIG && GGFERTIG.stand.laeuft)
      ) {
        const jetzt = H.stand(),
          k = GBAU.state.entw.cur;
        GG.verlauf.zurueck();
        await H.ruhe(1);
        const da = H.stand(),
          k2 = GBAU.state.entw.cur;
        // (there was nothing left to take back: then „Wiederholen“ goes on from here)
        if (da !== jetzt) {
          GG.verlauf.vor();
          await H.ruhe(1);
          if (!H.gleich(H.stand(), jetzt))
            H.fund(
              'zurück und wieder vor ergibt einen anderen Plan',
              'Schritt ' + n + ' (' + a + ')',
              JSON.stringify([k, k2, GBAU.state.entw.cur, GBAU.ui.undo.length]) + ' ' + H.erst(jetzt, H.stand())
            );
        }
      }
      // every fiftieth: does Esc clear the table?
      if (n % 50 === 0) await H.esc('Zufall, Schritt ' + n);
      // a new sheet before the plan gets too full to say anything
      if (n % 220 === 0 || GBAU.state.items.length > 45) {
        await H.esc('Zufall, Schritt ' + n);
        await H.neuAnfang(R.aus(O));
        H.tu('— leeres Blatt —');
        if (n === 660) [Z0, W0] = [H.zaehl(), H.wovon()]; // (as with the cards: what is kept to be quick is there by now)
      }
      if (Date.now() - zuletzt > 60000) {
        zuletzt = Date.now();
        zeile(
          `Schritt ${n}, ${H.n} Handlungen, ${GBAU.state.items.length} Dinge, ${H.funde.length} Funde, ${H.speicher()}`
        );
      }
    }
    await H.neuAnfang();
    await H.ruhe(4);
    const Z1 = H.zaehl(),
      W1 = H.wovon();
    zeile(`Saat ${saat}: ${n} Schritte ${JSON.stringify(zaehler)}`);
    zeile(waechst(W0, W1));
    zeile('lebt vorher  ' + JSON.stringify(Z0) + '\nlebt nachher ' + JSON.stringify(Z1));
    return { saat, schritte: n, vorher: Z0, nachher: Z1 };
  };

  // every tool and window: opened from „Werkzeuge“, every button in it once, closed with Esc; the views, the seasons, the hours, on foot and back
  TEILE.wechsel = async ({ wahl, zeile }) => {
    const [i, n] = /\d+\/\d+/.test(wahl) ? wahl.split('/').map(Number) : [1, 1],
      O = H.plaetze(6);
    // a small plan, so that every tool has something to say
    GBAU.add('laube', O[0][0], O[0][1], { stufe: true });
    if (O[1]) GBAU.add('beet-frei', O[1][0], O[1][1], {});
    if (O[2]) GBAU.add('gartenbank', O[2][0], O[2][1], {});
    if (O[3]) GPLAN.add(GPLAN.data.db.list.find(p => p.schicht === 'baum').id, O[3][0], O[3][1]);
    await H.ruhe(4);
    const F = GG.funktionen().map(f => f.id);
    zeile('Werkzeuge und Fenster: ' + F.join(' '));
    const E = [];
    for (const v of ['vogel', 'plan', 'fuss']) for (const id of F) E.push([v, id]);
    let k = 0;
    for (const [v, id] of E.filter((e, j) => j % n === i - 1)) {
      await H.esc('vor ' + id);
      if (GG.ansichtNow() !== v) {
        H.tu('Ansicht ' + v);
        H.klick(`#gghebel [data-v=${v}]`);
        await H.lande();
        if (GG.ansichtNow() !== v) H.fund('Ansicht wechselt nicht', v);
      }
      const f = GG.funktionen().find(q => q.id === id);
      if (!f) {
        zeile(v + ' / ' + id + ': gibt es hier nicht');
        continue;
      }
      const t = Date.now(),
        fu = H.funde.length,
        r = await H.fenster(() => f.tu(), v + ' / ' + f.name, { max: v === 'vogel' ? 70 : 12 });
      k++;
      zeile(
        `${v} / ${id} · offen ${r.war.join(' ') || '–'} · ${r.n} Knöpfe${r.geaendert ? ' · Plan geändert' : ''} · ${Math.round((Date.now() - t) / 100) / 10} s${H.funde.length > fu ? ' · FUNDE ' + (H.funde.length - fu) : ''}`
      );
    }
    return { fenster: k };
  };

  // ---------------------------------------------------------------- saved, loaded, the same again ----------------------------------------------------------------
  const lies = () => {
      const E = GBAU.state.entw,
        S = GG.summe();
      return {
        cur: E.cur,
        namen: { ...(E.namen || {}) },
        stand: JSON.parse(H.stand()),
        rest: Object.fromEntries(
          Object.entries(E.rest).map(([k, d]) => [k, { items: d.items, best: d.best || {}, pfl: d.pfl || [] }])
        ),
        summe: [S.n, S.alles, S.eigen, +S.m3.toFixed(3)],
        holz: GBAU.listText(),
        pflanzen: GPLAN.listText('plan'),
        steht: GB3D.S.n,
      };
    },
    vergleiche = (soll, wo) => {
      const ist = JSON.parse(JSON.stringify(lies()));
      let n = 0;
      for (const k of Object.keys(soll)) {
        const a = JSON.stringify(soll[k]),
          b = JSON.stringify(ist[k]);
        if (a === b) continue;
        n++;
        let i = 0;
        while (a[i] === b[i]) i++;
        H.fund(
          wo + ': ' + k + ' ist nicht mehr dasselbe',
          '…' + a.slice(Math.max(0, i - 120), i + 120) + ' ≠ …' + b.slice(Math.max(0, i - 120), i + 120)
        );
      }
      return n;
    };
  // a plan with one of everything: every type with choices of its own, plants, the garden of today changed, a second draft with a name
  TEILE.voll = async ({ zeile }) => {
    const R = wuerfel(4711),
      bd = GPLAN.site().boundary,
      x0 = Math.min(...bd.map(p => p[0])),
      y0 = Math.min(...bd.map(p => p[1])),
      typen = GBKAT.TYPEN.filter(T => T.id !== 'leitung');
    H.tu('ein Plan mit allem');
    GBAU.mehrere(add =>
      typen.forEach((T, i) => {
        const o = {};
        for (const e of T.wahl || []) o[e.k] = R.aus(e.opt).id;
        for (const k of ['w', 'd', 'h']) if (R.f() < 0.5) o[k] = Math.round(R.zw(...T.lim[k]) * 10) / 10;
        if (!(T.fest || []).includes('farbe')) o.farbe = R.aus(GBKAT.FARBEN).id;
        if (R.f() < 0.3) Object.assign(o, { jahr: 2027 + R.i(3), stand: R.aus(['idee', 'geplant', 'gebaut']) });
        add({ typ: T.id, x: x0 + 2 + (i % 12) * 2.4, y: y0 + 3 + Math.floor(i / 12) * 5.3, az: 15 * R.i(24), o });
      })
    );
    // the garden of today put right: a tree nobody had drawn, one that is gone
    if (window.GGBEST && GGBEST.ergaenze) {
      H.tu('ein Baum von heute dazu');
      GGBEST.ergaenze('cherry', x0 + 9, y0 + 9);
      GG.waehle(null);
    }
    // power, water: devices with cables and pipes between them
    if (window.GGVS)
      for (const st of ['licht', 'trinken'])
        try {
          H.tu('Versorgung: ' + st);
          GGVS.einbauen(st);
          await H.ruhe(2);
        } catch (e) {
          H.fund('Versorgung lässt sich nicht einbauen', st + ' ' + String(e.stack || e).slice(0, 500));
        }
    await H.ruhe(6);
    H.pruefe('voller Plan');
    GBAU.bestand({
      holzhaus: { dx: 0.6, dy: -0.4, da: 10 },
      garage: { weg: true },
      umbau: { bungalow: { farbe: 'rot' } },
    });
    const B = window.GGBEST ? GGBEST.baeume() : [];
    if (B.length) GBAU.baum(B[0].idx, true);
    GPLAN.data.db.list
      .filter((p, i) => i % 9 === 0)
      .forEach((p, i) => GPLAN.add(p.id, x0 + 4 + (i % 8) * 3, y0 + 6 + Math.floor(i / 8) * 9));
    GBAU.draftName('A', 'Alles „einmal“ <b>');
    await H.ruhe(4);
    // a second one, and back
    GG.entwurf.neu('Zweiter Entwurf', {
      items: GBAU.state.items.slice(0, 6),
      pflanzen: GPLAN.plannedGet().slice(0, 3),
    });
    await H.ruhe(2);
    GG.entwurf.zeige('A');
    await H.ruhe(6);
    H.pruefe('voller Plan, zwei Entwürfe');
    const soll = JSON.parse(JSON.stringify(lies()));
    zeile(
      `${soll.stand[0].length} Dinge (${soll.stand[0].filter(e => e.typ === 'leitung').length} Leitungen), ${soll.stand[2].length} Pflanzen, stehen: ${soll.steht}, ${soll.summe.join(' / ')}, ${Math.round(localStorage.getItem('pav-gbau-v1').length / 1000)} KB`
    );
    if (soll.steht !== soll.stand[0].length)
      H.fund('nicht alles steht im Garten', soll.steht + ' von ' + soll.stand[0].length);
    // the same thing in another draft: every thing where it was, as it was; what names another thing (the ends of a cable) names the same one
    const D = k =>
        k === GBAU.state.entw.cur ? { items: GBAU.state.items, best: GBAU.state.best } : GBAU.state.entw.rest[k],
      kurz = L => {
        const nr = new Map(L.map((e, i) => [e.id, i]));
        return JSON.stringify(
          L.map(e => {
            const o = JSON.parse(JSON.stringify(e.o));
            // (what the program measures itself with every change: haerte_seite.js gleich)
            delete o.wirt;
            if (e.typ === 'vs-zentrale') delete o.schrank;
            for (const q of ['von', 'nach'])
              if (Array.isArray(o[q]) && nr.has(o[q][0])) o[q] = ['Ding ' + nr.get(o[q][0]), o[q][1]];
            // (… and the planned house a lean-to is built on to, 'p:<its number>')
            if (typeof o.an === 'string' && o.an.startsWith('p:') && nr.has(+o.an.slice(2)))
              o.an = 'Ding ' + nr.get(+o.an.slice(2));
            return [e.typ, +e.x.toFixed(3), +e.y.toFixed(3), +e.az.toFixed(3), o];
          })
        );
      },
      wieVon = (von, nach, wo) => {
        const a = kurz(D(von).items),
          b = kurz(D(nach).items);
        if (a !== b) {
          let i = 0;
          while (a[i] === b[i]) i++;
          H.fund(
            wo + ' ist etwas anderes',
            `${D(von).items.length} / ${D(nach).items.length} Dinge, …${a.slice(Math.max(0, i - 150), i + 100)} ≠ …${b.slice(Math.max(0, i - 150), i + 100)}`
          );
        }
        if (JSON.stringify(D(von).best || {}) !== JSON.stringify(D(nach).best || {}))
          H.fund(wo + ': der Garten von heute ist anders', JSON.stringify([D(von).best, D(nach).best]));
      };
    // „Als neuen Entwurf kopieren“
    H.tu('Entwurf A kopieren');
    GG.zeigeFenster('entwplus');
    await H.ruhe(2);
    H.klick('#ggpop [data-akt=entwkopie]');
    await H.ruhe(5);
    const kopie = GBAU.state.entw.cur;
    if (kopie === 'A') H.fund('Entwurf lässt sich nicht kopieren', JSON.stringify(GBAU.state.entw.namen));
    else {
      wieVon('A', kopie, 'Kopie des Entwurfs');
      // changed in the copy, unchanged in A
      const vorA = kurz(D('A').items);
      GBAU.setOpt(GBAU.state.items[0].id, 'farbe', 'blau');
      GBAU.remove(GBAU.state.items[1].id);
      await H.ruhe(2);
      if (kurz(D('A').items) !== vorA) H.fund('eine Änderung in der Kopie ändert auch das Original', kopie);
      GG.entwurf.zeige('A');
      GBAU.draftClear(kopie);
      await H.ruhe(4);
      vergleiche(soll, 'nach der Kopie');
    }
    // as a file, and the file into free drafts
    if (window.GGDATEI) {
      const T = GGDATEI.text(['A', 'B']),
        r = GGDATEI.lies(T);
      await H.ruhe(3);
      if (!r.ok || r.n !== 2) H.fund('Datei lässt sich nicht laden', JSON.stringify(r));
      else {
        wieVon('A', r.namen[0], 'aus der Datei');
        wieVon('B', r.namen[1], 'aus der Datei (B)');
        GG.entwurf.zeige('A');
        for (const k of r.namen) GBAU.draftClear(k);
        await H.ruhe(4);
        vergleiche(soll, 'nach dem Laden der Datei');
      }
    }
    // to the other draft and back
    GG.entwurf.zeige('B');
    await H.ruhe(4);
    H.pruefe('Entwurf B');
    GG.entwurf.zeige('A');
    await H.ruhe(6);
    vergleiche(soll, 'nach Entwurf B und zurück');
    return gemerkt(soll);
  };
  // what has to be there after the next start, and the store to start with
  const gemerkt = (soll = JSON.parse(JSON.stringify(lies()))) => ({
    soll,
    speicher: Object.fromEntries(
      Array.from({ length: localStorage.length }, (_, i) => localStorage.key(i)).map(k => [k, localStorage.getItem(k)])
    ),
  });
  // … after the page was loaded anew with that store
  TEILE.istDa = async ({ wahl, zeile }) => {
    const soll = JSON.parse(wahl);
    H.pruefe('neu geladen');
    const n = vergleiche(soll, 'neu geladen');
    zeile('neu geladen: ' + (n ? n + ' Unterschiede' : 'alles gleich'));
  };
  // a plan as V21, V22 or V23 saved it, opened now (fixtures/entwuerfe_alt.json); at the real place it lies turned with the garden
  // the plan of a newer version in this one (preview and site share one store): what is unknown here is kept, through every way a draft can go
  // (gbau/gb_fremd.js). The runner put it into the store (haerte.mjs): beside every unknown thing there is a known one at the same place
  TEILE.fremd = async ({ wahl, zeile }) => {
    const P = JSON.parse(wahl),
      U = GBAU.state,
      fremde = d => ((d && d.fremd && d.fremd.items) || []).map(it => it.typ + it.id).sort(),
      gibt = L =>
        L.filter(it => /^neu-/.test(it.typ) || it.o.haengt)
          .map(it => it.typ + it.id)
          .sort(),
      gleich = (a, b, was) => {
        if (JSON.stringify(a) !== JSON.stringify(b)) H.fund('Unbekanntes geht verloren', was, JSON.stringify([a, b]));
      },
      rest = k => (k === U.entw.cur ? U : U.entw.rest[k]),
      text = () => JSON.parse(localStorage.getItem('pav-gbau-v1'));
    zeile(`${U.items.length} von ${P.items.length} Dingen bekannt, ${fremde(U).length} warten`);
    if (U.items.length !== P.items.length - gibt(P.items).length)
      H.fund('Bekanntes fehlt', U.items.length + ' von ' + P.items.length);
    gleich(fremde(U), gibt(P.items), 'beim Laden');
    gleich(fremde(U.entw.rest.B), gibt(P.entw.rest.B.items), 'beim Laden, Entwurf B');
    gleich(U.fremd && U.fremd.best, { 'neu-brunnen': { weg: true } }, 'beim Laden, der Garten von heute');
    // it was turned with the garden: the known thing at the same place says where to
    for (const it of U.fremd.items.filter(q => /^neu-/.test(q.typ))) {
      const b = U.items.find(q => q.id === it.o.wie);
      if (!b || Math.hypot(b.x - it.x, b.y - it.y) > 1e-3 || Math.abs(b.az - it.az) > 1e-3)
        H.fund('Unbekanntes liegt woanders', JSON.stringify([it, b]));
    }
    if (GPLAN.data.db.byId.has('neue-art') || !GPLAN.plannedGet().some(q => q.id === 'neue-art'))
      H.fund('Unbekanntes geht verloren', 'eine Pflanze, beim Laden');
    // the one sentence about it
    let satz = '';
    for (let i = 0; i < 30 && !satz; i++) {
      satz = H.gesagt().find(t => /neueren Fassung/.test(t)) || '';
      if (!satz) await H.warte(300);
    }
    if (!satz) H.fund('Niemand sagt etwas dazu', 'beim Start');
    zeile('gesagt: ' + satz);
    const A = fremde(U),
      B = fremde(U.entw.rest.B),
      o = H.plaetze(3);
    H.tu('eine Bank dazu');
    GBAU.add('gartenbank', o[0][0], o[0][1], {});
    await H.ruhe(2);
    gleich(fremde(text()), A, 'nach einer Änderung im Speicher');
    if (new Set([...U.items, ...U.fremd.items].map(it => it.id)).size !== U.items.length + U.fremd.items.length)
      H.fund('Zwei Dinge mit einer Nummer', 'nach dem Setzen');
    for (const k of ['B', 'A']) {
      H.tu('Entwurf ' + k);
      GG.entwurf.zeige(k);
      await H.ruhe(3);
      H.pruefe('Entwurf ' + k);
      gleich([fremde(rest('A')), fremde(rest('B'))], [A, B], 'Entwurf ' + k);
      gleich(
        [...GPLAN.plannedGet(), ...(U.entw.rest[k === 'A' ? 'B' : 'A'].pfl || [])].map(q => q.id).sort(),
        ['neue-art'],
        'die Pflanze, Entwurf ' + k
      );
    }
    H.tu('Als neuen Entwurf kopieren');
    const vor = U.items.length;
    H.klick('[data-gg=entwplus]');
    await H.ruhe(2);
    H.klick('[data-akt=entwkopie]');
    await H.ruhe(3);
    if (U.entw.cur === 'A' || U.items.length !== vor) H.fund('Kopie fehlt', U.entw.cur + ' ' + U.items.length);
    gleich(fremde(U).length, A.length, 'Kopie');
    H.tu('als Datei und zurück');
    const t = GGDATEI.text(['A', 'B']),
      r = GGDATEI.lies(t);
    await H.ruhe(3);
    if (!r.ok || r.n !== 2 || r.fremd !== A.length + B.length - 1)
      H.fund('Datei', JSON.stringify(r), 'erwartet ' + (A.length + B.length - 1) + ' unbekannte');
    gleich(
      r.namen.map(k => fremde(rest(k)).length),
      [A.length, B.length],
      'Datei'
    );
    H.tu('Entwurf leeren und zurück');
    GG.entwurf.zeige('A');
    await H.ruhe(2);
    const st = H.stand();
    GG.verlauf.gruppe('Entwurf leeren', () => GBAU.clear());
    await H.ruhe(2);
    gleich(fremde(U), [], 'geleert ist geleert');
    await H.rund(st, 'Entwurf leeren', true);
    GG.verlauf.zurueck();
    await H.ruhe(2);
    gleich(fremde(U), A, 'geleert und zurückgeholt');
    gleich(fremde(text()), A, 'geleert und zurückgeholt, im Speicher');
    H.pruefe('fremd');
  };
  // two windows of the page: what is planned in the other one stands here, too, and nobody writes over it (core/save.js folge)
  TEILE.zwei = async ({ zeile }) => {
    const K = 'pav-gbau-v1',
      G = 'pav-gplan-v1',
      O = H.plaetze(4),
      text = k => localStorage.getItem(k),
      // the other window writes into the store, and this one is told – in a real browser by the browser itself: a frame is a window, too
      dort = async (k, s) => {
        if (window.NACHBAU) {
          localStorage.setItem(k, s);
          window.dispatchEvent(Object.assign(new Event('storage'), { key: k, newValue: s, storageArea: localStorage }));
          return;
        }
        let f = H.q('#haerte-fenster');
        if (!f) {
          f = document.createElement('iframe');
          f.id = 'haerte-fenster';
          f.hidden = true;
          document.body.appendChild(f);
          await H.warte(100);
        }
        f.contentWindow.localStorage.setItem(k, s);
      },
      ids = () => GBAU.state.items.map(it => it.typ + it.id).join(' ');
    await H.neuAnfang();
    H.tu('eine Laube und eine Bank hier');
    const a = GBAU.add('laube', O[0][0], O[0][1], {}),
      b = GBAU.add('gartenbank', O[1][0], O[1][1], {});
    GPLAN.add(GPLAN.data.db.list[3].id, O[2][0], O[2][1]);
    await H.warte(400);
    await H.ruhe(2);
    H.tu('im anderen Fenster: Bank weg, Beet dazu, Laube rot, zweiter Entwurf, ein Baum');
    const P = JSON.parse(text(K)),
      Q = JSON.parse(text(G));
    P.items = P.items.filter(it => it.id !== b);
    P.items.find(it => it.id === a).o.farbe = 'rot';
    P.items.push({ id: P.nid, typ: 'beet-frei', x: O[1][0], y: O[1][1], az: 270, o: {} });
    P.nid++;
    P.entw.rest.B = {
      items: [{ id: 1, typ: 'gartenbank', x: O[3][0], y: O[3][1], az: 90, o: {} }],
      nid: 2,
      best: {},
      pfl: [],
    };
    P.entw.namen = { ...(P.entw.namen || {}), B: 'von drüben' };
    Q.items.push({ ...Q.items[0], x: Q.items[0].x + 2 });
    const s1 = JSON.stringify(P);
    await dort(K, s1);
    await dort(G, JSON.stringify(Q));
    await H.warte(600);
    await H.ruhe(3);
    H.pruefe('aus dem anderen Fenster');
    zeile('hier steht jetzt: ' + ids() + ', Pflanzen ' + GPLAN.state.items.length);
    if (ids() !== P.items.map(it => it.typ + it.id).join(' ')) H.fund('Das andere Fenster kommt nicht an', ids());
    if (GPLAN.state.items.length !== 2)
      H.fund('Die Pflanzen des anderen Fensters kommen nicht an', GPLAN.state.items.length);
    if (GB3D.S.n !== P.items.length) H.fund('Es steht nicht im Garten', GB3D.S.n + ' von ' + P.items.length);
    if (GBAU.draftName('B') !== 'von drüben') H.fund('Der zweite Entwurf fehlt', GBAU.draftName('B'));
    if (text(K) !== s1) H.fund('Beim Lesen wird schon wieder geschrieben', H.erst(s1, text(K)));
    if (!H.gesagt().some(t => /anderen Fenster/.test(t)))
      H.fund('Niemand sagt etwas dazu', H.gesagt().slice(-2).join(' | '));
    H.tu('hier weiter: noch eine Bank, und zurück');
    const vor = H.stand();
    GBAU.add('gartenbank', O[2][0] + 1, O[2][1] + 3, {});
    await H.ruhe(2);
    if (JSON.parse(text(K)).items.length !== 3) H.fund('Hier geplantes wird nicht gespeichert', text(K).slice(0, 200));
    await H.rund(vor, 'nach dem anderen Fenster', true);
    await H.neuAnfang();
    // earlier states, kept by themselves: emptied by mistake, taken back out of the drafts' menu – as a draft of its own
    if (!window.GGSTAENDE) return;
    H.tu('frühere Stände: planen, leeren, zurückholen');
    localStorage.removeItem(GGSTAENDE.KEY);
    SAVE.del(GGSTAENDE.KEY);
    GBAU.mehrere(add => {
      add({ typ: 'laube', x: O[0][0], y: O[0][1], az: 113.457, o: { farbe: 'rot' } });
      add({ typ: 'gartenbank', x: O[1][0], y: O[1][1], az: 30, o: {} });
    });
    GPLAN.add(GPLAN.data.db.list[3].id, O[2][0], O[2][1]);
    await H.warte(300);
    await H.ruhe(2);
    const plan = () =>
        JSON.stringify([
          GBAU.state.items.map(it => [it.typ, +it.x.toFixed(3), +it.y.toFixed(3), +it.az.toFixed(3), it.o]),
          GPLAN.plannedGet().map(q => [q.id, +q.x.toFixed(2), +q.y.toFixed(2)]),
        ]),
      soll = plan(),
      menue = async () => {
        if (!H.q('#ggpop') || H.q('#ggpop').hidden || H.q('#ggpop').dataset.k !== 'entwplus')
          H.klick('[data-gg=entwplus]');
        await H.ruhe(2);
      };
    await menue();
    H.klick('[data-akt=entwweg]');
    await H.ruhe(3);
    if (GBAU.state.items.length) H.fund('Entwurf leeren leert nicht', GBAU.state.items.length);
    await menue();
    const K1 = H.qa('#ggpop [data-akt^="stand:"]');
    zeile(
      'aufgehoben: ' +
        GGSTAENDE.liste()
          .map(e => [e.wann, e.name, e.inhalt].join(' · '))
          .join(' | ')
    );
    if (K1.length !== 1) H.fund('Der frühere Stand steht nicht im Menü', K1.length, (H.q('#ggpop') || {}).textContent);
    else {
      K1[0].click();
      await H.ruhe(4);
      H.pruefe('früherer Stand');
      if (GBAU.state.entw.cur !== 'B' || plan() !== soll)
        H.fund('Der frühere Stand kommt anders zurück', GBAU.state.entw.cur, H.erst(soll, plan()));
      zeile('zurück als Entwurf ' + GBAU.state.entw.cur + ' „' + GBAU.draftName(GBAU.state.entw.cur) + '“');
      if (GGSTAENDE.merke()) H.fund('Derselbe Stand wird zweimal aufgehoben', GGSTAENDE.liste().length);
    }
    // an old tab, open since before an update: it knows nothing of what was planned here and writes its old plan over the new one
    await H.neuAnfang();
    localStorage.removeItem(GGSTAENDE.KEY);
    SAVE.del(GGSTAENDE.KEY);
    GBAU.add('gartenbank', O[0][0], O[0][1], {});
    await H.warte(400);
    const damals = text(K);
    H.tu('hier fünf Dinge und ein zweiter Entwurf, dann schreibt ein alter Tab seinen Plan');
    for (let i = 0; i < 5; i++) GBAU.add('gartenbank', O[1][0] + i * 1.7, O[1][1], {});
    GG.entwurf.zeige('B');
    for (let i = 0; i < 4; i++) GBAU.add('gartenbank', O[2][0] + i * 1.7, O[2][1], {});
    await H.warte(400);
    await H.ruhe(2);
    H.gesagt().length = 0;
    await dort(K, damals);
    await H.warte(900);
    await H.ruhe(3);
    H.pruefe('ein alter Tab');
    const auf = GGSTAENDE.liste().map(e => e.inhalt);
    zeile('ein alter Tab schreibt: hier ' + GBAU.state.items.length + ' Ding, aufgehoben ' + auf.join(' | '));
    if (GBAU.state.items.length !== 1) H.fund('Der Plan des alten Tabs kommt nicht an', GBAU.state.items.length);
    if (!(auf.includes('6 Dinge') && auf.includes('4 Dinge')))
      H.fund('Was hier geplant war, ist weg', auf.join(' | ') || 'nichts aufgehoben');
    if (!H.gesagt().some(t => /Frühere Stände/.test(t)))
      H.fund('Niemand sagt, wo es liegt', H.gesagt().slice(-2).join(' | '));
    // … and a window that goes on with the same plan leaves nothing behind
    const n1 = GGSTAENDE.liste().length,
      P2 = JSON.parse(text(K));
    GBAU.add('gartenbank', O[0][0], O[0][1] + 3, {});
    await H.warte(400);
    const P3 = JSON.parse(text(K));
    P3.items.push({ ...P2.items[0], id: P3.nid++, x: P2.items[0].x + 4 });
    await dort(K, JSON.stringify(P3));
    await H.warte(900);
    await H.ruhe(2);
    if (GGSTAENDE.liste().length !== n1)
      H.fund('Ein Schritt im anderen Fenster hebt einen Stand auf', GGSTAENDE.liste().length + ' statt ' + n1);
    // two quick pushes on one tree of today are one step – not when a draft was changed in between (chance 3, step 678)
    await H.neuAnfang();
    if (window.GGBEST && GGBEST.groesse && GGBEST.groesse(1, 'h', -1)) {
      H.tu('Baum kleiner, anderer Entwurf und zurück, Baum kleiner, Rückgängig');
      GG.entwurf.zeige('B');
      GG.entwurf.zeige('A');
      const s1 = H.stand();
      GGBEST.groesse(1, 'h', -1);
      if (H.stand() === s1) H.fund('Der Baum wird nicht kleiner', 'Baum 1');
      GG.verlauf.zurueck();
      await H.ruhe(1);
      if (H.stand() !== s1) H.fund('Rückgängig nimmt nicht das Letzte zurück', 'Baum 1', H.erst(s1, H.stand()));
      zeile('Baum von heute: Rückgängig nimmt das Letzte zurück');
    } else H.fund('Kein Baum von heute zum Prüfen', '');
    await H.neuAnfang();
    // the store is full: the earlier states give way, then it is said – once
    H.tu('der Speicher ist voll');
    const wo = Object.prototype.hasOwnProperty.call(localStorage, 'setItem') ? localStorage : Storage.prototype,
      setItem = wo.setItem,
      n0 = H.KONS.length;
    H.gesagt().length = 0;
    wo.setItem = function () {
      throw new Error('QuotaExceededError');
    };
    GBAU.add('gartenbank', O[3][0], O[3][1], {});
    await H.ruhe(2);
    const satz = H.gesagt().filter(t => /hebt den Plan gerade nicht auf/.test(t));
    if (!satz.length) H.fund('Der Speicher ist voll, und niemand sagt es', H.gesagt().join(' | '));
    wo.setItem = setItem;
    GBAU.add('gartenbank', O[3][0] + 2, O[3][1], {});
    await H.ruhe(2);
    if (JSON.parse(text(K)).items.length !== GBAU.state.items.length)
      H.fund('Danach wird nicht mehr gespeichert', text(K).length);
    zeile('voller Speicher: ' + (satz[0] || '–'));
    H.KONS.length = Math.min(H.KONS.length, n0); // (that the store refused is what was asked for)
    H.extern();
    await H.neuAnfang();
  };
  // v26-haerte: four things that were broken stay whole
  TEILE.heil = async ({ zeile }) => {
    const O = H.plaetze(6),
      gleich = (a, b, was) => a === b || (H.fund(was, '', H.erst(a, b)), false),
      bis = async (f, ms = 8000) => {
        for (const t0 = Date.now(); !f() && Date.now() - t0 < ms;) await H.warte(40);
        return f();
      };
    // ---- „Gute Aufstellung“ is worked out for a moment: „Rückgängig“ stops it and takes nothing else back
    if (window.WPLATZ && GGWERKDA()) {
      const an = async () => {
          const knopf = () => H.q('#ggeig [data-gw=gut]');
          GG.waehle('bestand', 'werkstatt');
          await H.ruhe(2);
          // (a slow browser is still busy with what was stopped a moment ago)
          for (let i = 0; i < 100 && (!knopf() || knopf().disabled); i++) await H.warte(200);
          return knopf();
        },
        klick = async () => {
          const b = await an();
          if (!b) return H.fund('Knopf fehlt', 'Gute Aufstellung');
          H.tu('Gute Aufstellung');
          b.click();
        };
      GBAU.add('gartenbank', O[0][0], O[0][1], {});
      await H.ruhe(2);
      const v = H.stand();
      await klick();
      GG.verlauf.zurueck();
      await H.warte(2500);
      gleich(v, H.stand(), 'Gute Aufstellung und sofort Rückgängig: der Plan ist ein anderer');
      await klick();
      GBAU.add('gartenbank', O[1][0], O[1][1], {});
      GG.verlauf.zurueck();
      await H.warte(2500);
      gleich(v, H.stand(), 'Gute Aufstellung, eine Bank, Rückgängig: der Plan ist ein anderer');
      await klick();
      if (!(await bis(() => H.stand() !== v))) H.fund('Gute Aufstellung kommt nicht', '');
      const n = H.stand();
      GG.verlauf.zurueck();
      await H.ruhe(1);
      gleich(v, H.stand(), 'Gute Aufstellung, dann Rückgängig: der Plan ist ein anderer');
      GG.verlauf.vor();
      await H.ruhe(1);
      gleich(n, H.stand(), 'Gute Aufstellung, Rückgängig, Wiederholen: der Plan ist ein anderer');
      GG.verlauf.zurueck();
      zeile('Gute Aufstellung und Rückgängig: ' + H.funde.length + ' Funde');
      H.pruefe('Gute Aufstellung');
    }
    // ---- a ready garden on its way: „Rückgängig“ stops it and takes nothing else back, and the next card can be clicked at once
    await H.neuAnfang();
    {
      const K = await H.regale('gaerten'),
        karte = async i => {
          const c = await H.karteVon(K[i]);
          H.tu('Garten ' + K[i].name);
          c.click();
        };
      GBAU.add('gartenbank', O[0][0], O[0][1], {});
      await H.ruhe(2);
      const v = H.stand();
      for (const i of [0, 1]) {
        await karte(i);
        await H.warte(i ? 400 : 20);
        const da = H.stand() !== v; // (a fast machine: it stands already, and goes as one step)
        GG.verlauf.zurueck();
        await H.warte(2500);
        gleich(v, H.stand(), `${K[i].name}, ${da ? 'dann' : 'mittendrin'} Rückgängig: der Plan ist ein anderer`);
      }
      await karte(2);
      await H.warte(200);
      GG.verlauf.zurueck();
      await karte(3);
      if (!(await bis(() => H.stand() !== v, 60000)))
        H.fund('Angehalten, und der nächste Garten kommt nicht', K[3].name);
      await H.gartenDa(v);
      GG.verlauf.zurueck();
      await H.ruhe(3);
      gleich(v, H.stand(), 'Fertiger Garten, dann Rückgängig: der Plan ist ein anderer');
      zeile('Fertiger Garten und Rückgängig: ' + H.funde.length + ' Funde');
      H.pruefe('Fertiger Garten');
    }
    // ---- herbs are cut from the herb bed, and grow again
    await H.neuAnfang();
    if (window.GGERNTE) {
      GGERNTE.datum(175);
      const id = GBAU.add('beet-frei', O[0][0], O[0][1], { o: { pflanzung: 'kraeuter' } });
      await H.ruhe(4);
      const L = GGERNTE.orte(true).filter(o => o.it === id),
        arten = [...new Set(L.map(o => o.s))],
        reif = L.find(o => o.st && o.st.reif);
      zeile(`Kräuterbeet: ${L.length} Stellen zum Ernten, ${arten.join(' ')}`);
      for (const s of ['thymian', 'rosmarin', 'salbei', 'schnittlauch', 'petersilie'])
        if (!arten.includes(s)) H.fund('Im Kräuterbeet nicht zu ernten', s, arten.join(' '));
      if (!reif)
        H.fund('Im Kräuterbeet ist Ende Juni nichts reif', '', JSON.stringify(L.slice(0, 4).map(o => [o.s, o.st])));
      else {
        const k0 = GGERNTE.Z.korb.length;
        H.tu('ernten: ' + reif.s);
        GGERNTE.ernte(reif.key, true);
        await H.ruhe(3);
        const q = GGERNTE.orte(true).find(o => o.key === reif.key);
        if (GGERNTE.Z.korb.length <= k0) H.fund('Der Korb bleibt leer', reif.s);
        if (q && q.st && q.st.reif) H.fund('Geerntet und gleich wieder reif', reif.s);
      }
      H.pruefe('Kräuterbeet');
    }
    // ---- a large meadow lives through the years, and is what it was afterwards
    await H.neuAnfang();
    if (window.GGJAHRE) {
      const id = GBAU.add('wiese-frei', O[0][0], O[0][1], { o: { w: 13, d: 9 } });
      await H.ruhe(4);
      const netz = n => GB3D.LIVE.get(id).group.children.find(c => c.isMesh && c.material.name === n),
        weit = netz('wiese'),
        g0 = weit && weit.geometry,
        zahl = () => (weit.visible ? weit.geometry.index.count : 0),
        hoch = () => {
          const p = weit.geometry.attributes.position.array;
          let m = -1e9;
          for (let i = 1; i < p.length; i += 3) m = Math.max(m, p[i]);
          return +m.toFixed(3);
        };
      if (!weit) H.fund('Eine große Wiese ohne die Fläche aus Halmen', '');
      else {
        GGJAHRE.zeige(true);
        await H.ruhe(3);
        const B = [];
        // (today is the first of June: each time early summer, before it is mown)
        for (const t of [0, 1, 5]) {
          GGJAHRE.zeit(t);
          await H.ruhe(2);
          B.push([t, zahl(), hoch(), weit.geometry !== g0]);
        }
        zeile('Wiese über die Jahre: ' + JSON.stringify(B));
        if (B.some(b => !b[3]) || new Set(B.map(b => b[1] + ':' + b[2])).size < 2)
          H.fund('Die große Wiese wächst in „Jahre“ nicht mit', '', JSON.stringify(B));
        H.pruefe('Jahre');
        GGJAHRE.zeige(false);
        await H.ruhe(3);
        if (weit.geometry !== g0 || !weit.visible) H.fund('Nach „Jahre“ ist die Wiese nicht mehr dieselbe', '');
      }
    }
    // ---- a tree house: its plants are there in the pictures of its styles and while one sees how it is built
    await H.neuAnfang();
    if (GBKAT.typ('baumhaus')) {
      const id = GBAU.add('baumhaus', O[0][0], O[0][1], {});
      GG.waehle('bau', id);
      await H.ruhe(3);
      const pflanzen = () => {
          let n = 0;
          GB3D.LIVE.get(id).group.traverse(m => {
            if (m.isMesh && m.visible && /^(gruen|wiese)$|pflanze/.test(m.material.name || '')) n++;
          });
          return n;
        },
        sonst = pflanzen();
      if (GGAUFBAU.zeige(id, 99) !== false) {
        await H.ruhe(4);
        zeile(`Baumhaus: ${sonst} Netze mit Pflanzen, im Aufbau ${pflanzen()}`);
        if (sonst && !pflanzen()) H.fund('„Aufbau zeigen“ am Baumhaus zeigt keine Pflanzen', '');
        GGAUFBAU.ende();
      }
      const st = H.q('#ggeig [data-stil-var]');
      if (st) {
        st.click();
        await H.ruhe(6);
      }
      H.pruefe('Baumhaus');
    }
    await H.neuAnfang();
  };
  const GGWERKDA = () => WPLATZ.liste().length > 2;
  // v26-haerte: the guard for whoever tidies up. A plan as an older version saved it is loaded, thing by thing compared with what V25b made of it (ref: one
  // short mark per thing, nachbau/schutz_v25b.json), every thing is taken hold of once – chosen, pushed, turned, its „Ausführung“ changed – and each of that
  // taken back; in the end the plan is what it was, is saved as that and comes back as that (the second start: haerte.mjs).
  // no ref: the marks are only collected (SCHREIB=1 haerte.mjs schutz V25b writes them down)
  const marke = it => {
    const o = JSON.stringify([it.typ, +it.x.toFixed(3), +it.y.toFixed(3), +it.az.toFixed(2), it.o], (k, v) =>
      v && typeof v === 'object' && !Array.isArray(v)
        ? Object.fromEntries(Object.entries(v).sort((a, b) => (a[0] < b[0] ? -1 : 1)))
        : typeof v === 'number'
          ? +v.toFixed(4)
          : v
    );
    let h = 0x811c9dc5;
    for (let i = 0; i < o.length; i++) h = Math.imul(h ^ o.charCodeAt(i), 0x01000193) >>> 0;
    return h.toString(36);
  };
  // the row „Ausführung“ in the properties of the thing chosen (gg/gg_familie_tausch.js): its buttons but for the one that is set
  const ausfuehrung = () =>
    H.qa('#ggeig [role=group][aria-label="Ausführung"] button').filter(
      b => !b.disabled && b.getAttribute('aria-pressed') !== 'true'
    );
  TEILE.schutz = async ({ wahl, zeile, reicht }) => {
    const { plaene, nurMarken } = JSON.parse(wahl),
      marken = {},
      n = { dinge: 0, geschoben: 0, gedreht: 0, mitAusfuehrung: 0, getauscht: 0 };
    for (const [nr, p] of plaene.entries()) {
      // (the first one lies in the store since the start; the next ones come as if another window of the page had written them: the same reading)
      if (nr) {
        const s = JSON.stringify(p.plan);
        localStorage.setItem('pav-gbau-v1', s);
        window.dispatchEvent(
          Object.assign(new Event('storage'), { key: 'pav-gbau-v1', newValue: s, storageArea: localStorage })
        );
        await H.warte(500);
        await H.ruhe(6);
      }
      marken[p.name] = await einer(p, n, zeile, reicht, nurMarken);
      if (nurMarken && H.ablage) H.ablage(p.name, marken[p.name]);
    }
    await H.warte(400);
    return { marken, zahlen: n, ...gemerkt() };
  };
  // teil: 'nur' – loaded, compared, saved, loaded again; '1/3' – every kind of thing taken hold of once, the first of three slices; '' – every single thing
  async function einer({ name, plan: P, ref, teil }, n, zeile, reicht, nurMarken) {
    const E = GBAU.state.entw,
      marken = {};
    GBAU.draftName(E.cur, GBAU.draftName(E.cur));
    H.pruefe('Entwurf aus ' + name);
    const soll = H.stand();
    for (const k of ['A', ...Object.keys(P.entw.rest)]) {
      if (GBAU.state.entw.cur !== k) GG.entwurf.zeige(k);
      await H.ruhe(5);
      const wer = name + ', Entwurf ' + k;
      H.pruefe(wer);
      const I = GBAU.state.items,
        war = P.entw.rest[k] ? P.entw.rest[k].items : P.items;
      if (I.length !== war.length) H.fund('Dinge fehlen', wer + ': ' + I.length + ' statt ' + war.length);
      marken[k] = I.map(it => it.id + ':' + marke(it)).join(' ');
      if (ref) {
        const soll = new Map((ref[k] || '').split(' ').map(t => t.split(':')));
        for (const it of I) {
          const w = soll.get(String(it.id));
          soll.delete(String(it.id));
          // (whether the power centre stands in a cabinet of its own is worked out anew with the first change: vs/vs_strom_platz.js anlehnen)
          const mit = s => marke({ ...it, o: { ...it.o, schrank: s } }),
            passt = it.typ === 'vs-zentrale' ? [true, false, undefined].map(mit) : [marke(it)];
          if (!passt.includes(w))
            H.fund('steht anders da als in V25b', it.typ, wer + ' ' + JSON.stringify([it.id, it.x, it.y, it.az, it.o]));
        }
        if (soll.size) H.fund('Dinge fehlen gegenüber V25b', [...soll.keys()].join(' '), wer);
      }
      if (!nurMarken && teil !== 'nur' && (!teil || k === 'A')) await anfassen(wer, n, reicht, teil);
      zeile(`${wer}: ${I.length} Dinge, bis hier ${JSON.stringify(n)}, ${H.funde.length} Funde`);
    }
    if (GBAU.state.entw.cur !== 'A') GG.entwurf.zeige('A');
    await H.ruhe(5);
    if (!H.gleich(H.stand(), soll)) H.fund('Entwurf A ist nicht mehr, was er war', name, H.erst(soll, H.stand()));
    return marken;
  }
  // every thing of the draft shown: chosen, pushed along, turned, exchanged – each of it taken back
  async function anfassen(wer, n, reicht, teil) {
    const anfang = H.stand(),
      [i0, von] = (teil || '1/1').split('/').map(Number),
      arten = new Map();
    for (const it of GBAU.state.items) {
      const k = it.typ === 'ding' ? 'ding ' + ((it.o.moebel || [])[0] || {}).d : it.typ;
      if (!teil || !arten.has(k)) arten.set(teil ? k : it.id, it);
    }
    for (const { id, typ } of [...arten.values()].filter((e, i) => i % von === i0 - 1)) {
      const T = GBKAT.typ(typ),
        it = () => GBAU.state.items.find(e => e.id === id),
        wo = `${wer}: ${typ} ${id}`,
        waehle = async () => {
          GG.waehle('bau', id);
          await H.ruhe(1);
        };
      if (!reicht()) return void H.fund('Die Zeit reicht nicht', wer);
      if (!T || typ === 'leitung') continue;
      n.dinge++;
      await waehle();
      H.pruefe('gewählt: ' + wo);
      const e = H.q('#ggeig');
      if (!GG.sel || GG.sel.id !== id) H.fund('lässt sich nicht wählen', wo);
      else if (!e || !e.textContent.trim()) H.fund('zeigt keine Eigenschaften', wo);
      const v = H.stand(),
        // (what leans on a wall or belongs to the brook takes its place anew: it may stay where it is)
        fest = T.anbau || T.anWand || T.ufer;
      GBAU.setze(id, { x: it().x + 0.4, y: it().y + 0.2 });
      await H.ruhe(1);
      H.pruefe('geschoben: ' + wo);
      if (H.stand() !== v) {
        n.geschoben++;
        await H.rund(v, 'schieben: ' + wo, true);
      } else if (!fest) H.fund('lässt sich nicht schieben', wo);
      await waehle();
      H.taste('r');
      await H.ruhe(1);
      H.pruefe('gedreht: ' + wo);
      if (H.stand() !== v) {
        n.gedreht++;
        await H.rund(v, 'drehen: ' + wo, true);
      } else if (!fest) H.fund('lässt sich nicht drehen', wo);
      // another „Ausführung“: the same place, the same heading, one step of „Rückgängig“
      await waehle();
      const zahl = ausfuehrung().length;
      if (zahl) n.mitAusfuehrung++;
      for (const i of new Set([0, Math.floor(zahl / 2), zahl - 1])) {
        const b = i >= 0 && ausfuehrung()[i];
        if (!b) continue;
        const a = it(),
          [x, y, az] = [a.x, a.y, a.az],
          m = GBAU.state.items.length,
          was = wo + ' → ' + (b.title || b.getAttribute('aria-label') || b.textContent).trim().slice(0, 40);
        H.tu(was);
        b.click();
        await H.ruhe(2);
        H.pruefe(was);
        if (H.stand() === v) continue; // (the one it has)
        n.getauscht++;
        // (a straight piece of old becomes a drawn form with a middle of its own, and takes the pieces along that it hung together with)
        const j = GBAU.state.items.find(q => q.id === (GG.sel || {}).id),
          form = !!T.frei || (j && !!(GBKAT.typ(j.typ) || {}).frei),
          // (a hand pump in the place of an electric one: the cable and the pipe that hung on it go, and come back with it)
          leitungen = /^vs-/.test(typ) && GBAU.state.items.length < m;
        if (GBAU.state.items.length !== m && !form && !leitungen)
          H.fund('Tauschen ändert die Zahl der Dinge', was, GBAU.state.items.length + ' statt ' + m);
        if (!j) H.fund('Nach dem Tauschen ist nichts gewählt', was);
        else if (
          !fest &&
          (Math.hypot(j.x - x, j.y - y) > (form ? 3 : 0.01) ||
            (!form && Math.abs(((j.az - az + 540) % 360) - 180) > 0.1))
        )
          H.fund('Nach dem Tauschen steht es woanders', was, JSON.stringify([x, y, az, j.x, j.y, j.az]));
        await H.rund(v, 'tauschen: ' + was, true);
        await waehle();
      }
    }
    if (!H.gleich(H.stand(), anfang)) H.fund('am Ende ist der Plan ein anderer', wer, H.erst(anfang, H.stand()));
  }
  // v26-haerte: one change in a large plan (V25b's, 403 things) builds what has changed, not everything anew: stores for 200 and 300 built things were
  // emptied in the middle of every round by a plan with more of them, and each click then took seconds. Counted, not timed: the same on every machine
  TEILE.gross = async ({ zeile }) => {
    const alt = GBBAU.build,
      wer = new Map();
    let n = 0;
    GBBAU.build = (...a) => {
      n++;
      wer.set(a[0], (wer.get(a[0]) || 0) + 1);
      return alt(...a);
    };
    for (const typ of ['gartenbank', 'hochbeet', 'laube', 'vs-modul', 'weg-frei']) {
      const it = GBAU.state.items.find(e => e.typ === typ);
      if (!it) continue;
      for (const runde of [1, 2]) {
        n = 0;
        wer.clear();
        const v = H.stand(),
          t = performance.now();
        GG.waehle('bau', it.id);
        await H.ruhe(2);
        GBAU.setze(it.id, { x: it.x + 0.4, y: it.y + 0.2 });
        for (let i = 0; i < 2; i++) {
          await H.ruhe(2);
          await H.warte(250);
        }
        const schieben = Math.round(performance.now() - t);
        GG.verlauf.zurueck();
        for (let i = 0; i < 2; i++) {
          await H.ruhe(2);
          await H.warte(250);
        }
        zeile(
          `großer Plan (${GBAU.state.items.length} Dinge), ${typ} ${it.id} gewählt und geschoben, Runde ${runde}: ${n} Bauten neu, ${schieben} ms, zurück ${Math.round(performance.now() - t - schieben)} ms`
        );
        if (runde === 2 && n > 40)
          H.fund('Ein Klick baut den ganzen Plan neu', typ, n + ' Bauten: ' + JSON.stringify([...wer].slice(0, 12)));
        if (!H.gleich(H.stand(), v))
          H.fund('Rückgängig gibt etwas anderes zurück', 'großer Plan, ' + typ, H.erst(v, H.stand()));
      }
    }
    GBBAU.build = alt;
    H.pruefe('großer Plan');
  };
  TEILE.alt = async ({ wahl, zeile }) => {
    const P = JSON.parse(wahl),
      I = GBAU.state.items,
      nah = (a, b) => Math.abs(a - b) < 2e-3;
    // (what leans on a wall took hold of it while the plan was read; it is written with the next change – here a name)
    GBAU.draftName(GBAU.state.entw.cur, GBAU.draftName(GBAU.state.entw.cur));
    H.pruefe('alter Plan');
    if (I.length !== P.items.length) H.fund('Dinge fehlen', I.length + ' statt ' + P.items.length);
    let fest = 0;
    for (const a of P.items) {
      const b = I.find(e => e.id === a.id),
        T = GBKAT.typ(a.typ);
      if (!b || b.typ !== a.typ) {
        H.fund('Ding fehlt', a.typ);
        continue;
      }
      // (what leans on a wall or belongs to the brook takes its place anew)
      if (T.anbau || T.anWand || T.ufer) continue;
      fest++;
      const [x, y] = GBLAGE.an ? LAGE.nach(a.x, a.y) : [a.x, a.y],
        az = GBLAGE.an ? LAGE.az(a.az) : a.az;
      if (!nah(b.x, x) || !nah(b.y, y) || !nah((((b.az - az) % 360) + 540) % 360, 180))
        H.fund(
          'steht woanders',
          a.typ + ' ' + JSON.stringify([a.x, a.y, a.az, '→', b.x, b.y, b.az, 'erwartet', x, y, az])
        );
      for (const k of Object.keys(a.o))
        if (JSON.stringify(b.o[k]) !== JSON.stringify(a.o[k]))
          H.fund('Wahl ist eine andere', `${a.typ}.${k} ${JSON.stringify(a.o[k])} → ${JSON.stringify(b.o[k])}`);
    }
    const E = GBAU.state.entw;
    for (const [k, d] of Object.entries(P.entw.rest)) {
      const e = E.rest[k];
      if (!e || e.items.length !== d.items.length || (e.pfl || []).length !== d.pfl.length)
        H.fund(
          'Entwurf nicht vollständig',
          k + ' ' + JSON.stringify([e && e.items.length, d.items.length, e && (e.pfl || []).length, d.pfl.length])
        );
    }
    if (JSON.stringify(E.namen) !== JSON.stringify(P.entw.namen))
      H.fund('Namen der Entwürfe', JSON.stringify([E.namen, P.entw.namen]));
    const B = GBAU.state.best;
    if (!(B.garage && B.garage.weg && B.holzhaus && B.umbau && B.umbau.bungalow && B.baeume && B.baeume.length === 2))
      H.fund('Der Garten von heute ist nicht wie im Entwurf', JSON.stringify(B));
    zeile(`${I.length} Dinge, davon ${fest} am selben Platz verglichen, stehen: ${GB3D.S.n}`);
    if (GB3D.S.n !== I.length) H.fund('nicht alles steht im Garten', GB3D.S.n + ' von ' + I.length);
    for (const k of [...Object.keys(P.entw.rest), 'A']) {
      GG.entwurf.zeige(k);
      await H.ruhe(5);
      H.pruefe('alter Plan, Entwurf ' + k);
      zeile(
        `Entwurf ${k} „${GBAU.draftName(k)}“: ${GBAU.state.items.length} Dinge, ${GPLAN.plannedGet().length} Pflanzen, etwa ${Math.round(GG.summe().alles)} €`
      );
      if (!Number.isFinite(GG.summe().alles)) H.fund('Summe ist keine Zahl', k);
    }
    // one more change is saved beside what was there
    const vor = H.stand();
    GBAU.add('gartenbank', 0, 0, {});
    await H.ruhe(1);
    await H.rund(vor, 'im alten Plan etwas dazu', true);
  };

  // ---------------------------------------------------------------- the shop's window (Falko, 22.12.2026: „konnte ich das Einkaufsfenster nicht schließen“) ----------------------------------------------------------------
  TEILE.laden = async ({ zeile }) => {
    const da = () => {
        const p = document.getElementById('kassepanel');
        return !!p && H.sichtbar(p);
      },
      kasse = { R: { U: { name: 'Markt', id: 'haerte' } }, K: { i: 1, walker: false } },
      ware = () => (WAREN.alle ? WAREN.alle()[0].id : 'brot'),
      warten = async (f, ms = 20000) => {
        for (let t = 0; t < ms && !f(); t += 100) await H.warte(100);
        return f();
      };
    for (const modus of ['Planer', 'Spiel']) {
      if (modus === 'Spiel') {
        GBAU.exit();
        await H.ruhe(4);
      }
      const wege = {
        Esc: () => H.taste('Escape'),
        Kreuz: () => H.klick('#kassepanel h3 button'),
      };
      for (const [w, zu] of Object.entries(wege)) {
        // while the goods are still being scanned, and when the sum is said
        for (const wann of ['beim Scannen', 'an der Summe', 'nach dem Bezahlen']) {
          LKAUF.zurueck(true);
          LKAUF.nimm('brot', 2);
          H.tu(`Kasse, ${modus}, ${wann}, ${w}`);
          LKAUF.bezahlen(kasse);
          await H.ruhe(1);
          if (!da()) {
            H.fund('Das Einkaufsfenster geht nicht auf', modus + ' ' + wann);
            continue;
          }
          if (wann !== 'beim Scannen') await warten(() => !!H.q('#kassepanel button[data-k]'));
          if (wann === 'nach dem Bezahlen') {
            const b = H.q('#kassepanel button[data-k=karte]') || H.q('#kassepanel button[data-k]');
            if (b) b.click();
            await H.ruhe(1);
            if (!da()) continue; // (not enough money: the goods stay at the till, the window is gone already)
          }
          zu();
          await H.ruhe(1);
          if (da()) H.fund('Das Einkaufsfenster bleibt offen', `${modus}, ${wann}, ${w}`);
          if (HUD.open) {
            H.fund('Statt des Einkaufsfensters öffnet sich das Menü', `${modus}, ${wann}, ${w}`);
            HUD.setMenu(false);
          }
          if (LKAUF.status().busy)
            H.fund('Die Kasse ist nach dem Schließen noch beschäftigt', `${modus}, ${wann}, ${w}`);
          await H.warte(700);
          if (da()) H.fund('Das Einkaufsfenster kommt von selbst wieder', `${modus}, ${wann}, ${w}`);
          H.pruefe(`Kasse, ${modus}, ${wann}, ${w}`);
        }
      }
      zeile(modus + ': Kasse geprüft');
    }
    LKAUF.zurueck(true);
  };

  // ---------------------------------------------------------------- what grows and never goes ----------------------------------------------------------------
  // the same thing done again and again: after the third time nothing may be more than after the time before – objects of the scene, geometries, textures,
  // elements of the page, listeners
  TEILE.lecks = async ({ zeile, reicht }) => {
    const O = H.plaetze(6),
      misst = () => ({ ...H.zaehl(), hoerer: H.hoerer ? H.hoerer() : 0 }),
      EGAL = { objekte: 2, netze: 2, geometrien: 2, texturen: 1, programme: 0, elemente: 6, hoerer: 1 };
    // n times, and as many times more as long as something still grows (up to five rounds): a stock that is filled once stops growing, what sways
    // (birds, cars) comes down again – so the lowest of the second half of each round is what counts
    async function oft(was, tun, n = 6) {
      if (!reicht()) return void zeile('Zeit um vor: ' + was);
      const M = [],
        tief = (r, k) => Math.min(...M.slice(r * n + (n >> 1), (r + 1) * n).map(m => m[k]));
      let mehr = [];
      for (let r = 0; r < 5 && reicht(); r++) {
        H.tu(was + ` (${n}-mal)`);
        for (let i = 0; i < n; i++) {
          try {
            await tun(r * n + i);
          } catch (e) {
            H.fund('Der Test selbst ist gestolpert', was + ' ' + String(e.stack || e).slice(0, 400));
            return;
          }
          await H.ruhe(2);
          GAME.shot();
          H.pruefe(was);
          M.push(misst());
        }
        if (!r) continue;
        mehr = Object.keys(M[0])
          .map(k => [k, (tief(r, k) - tief(r - 1, k)) / n])
          .filter(([k, d]) => d > EGAL[k] / 3);
        if (!mehr.length) break;
      }
      zeile(
        `${was}: ${Object.keys(M[0])
          .map(k => `${k} ${M.map(m => m[k]).join(' ')}`)
          .join(' · ')}`
      );
      if (mehr.length)
        H.fund(
          'wird jedes Mal mehr: ' + mehr.map(e => e[0]).join(', '),
          was,
          mehr.map(([k, d]) => `${k} +${d.toFixed(1)} je Mal nach ${M.length}-mal`).join(', ')
        );
    }
    // things set and taken away, one of every kind of building
    for (const typ of [
      'laube',
      'weg-frei',
      'beet-frei',
      'teich-frei',
      'zaun-frei',
      'hecke-frei',
      'huegel-frei',
      'gartenbank',
      'jurte',
      'vs-modul',
      'ufer-bruecke',
      'kissen-decke',
      'feuerstelle',
    ])
      if (GBKAT.typ(typ))
        await oft('setzen und löschen: ' + typ, async () => {
          const id = GBAU.add(typ, O[0][0], O[0][1], { stufe: true });
          await H.ruhe(2);
          GAME.shot();
          GBAU.remove(id);
        });
    await oft('Pflanzen setzen und nehmen', async () => {
      for (const p of GPLAN.data.db.list.filter((q, i) => i % 20 === 3)) GPLAN.add(p.id, O[1][0], O[1][1]);
      await H.ruhe(2);
      GAME.shot();
      GPLAN.plannedClear();
    });
    const id = GBAU.add('laube', O[0][0], O[0][1], { stufe: true });
    GBAU.add('beet-frei', O[2][0], O[2][1], {});
    await H.ruhe(2);
    await oft('wählen und abwählen', async () => {
      GG.waehle('bau', id);
      await H.ruhe(1);
      GG.waehle(null);
    });
    await oft(
      'umbauen: Farbe, Dach, Größe',
      async i => {
        GBAU.setOpt(id, 'farbe', ['rot', 'blau', 'natur'][i % 3]);
        GBAU.setOpt(id, 'dach', ['pult', 'flach', 'sattel'][i % 3]);
        GBAU.setOpt(id, 'w', [3, 4, 5][i % 3]);
        await H.ruhe(2);
      },
      9
    );
    await oft('eine Karte in die Hand und weg', async () => {
      GG.arm('bau', 'blockhaus');
      H.zeiger('pointermove', H.pix(O[1][0], O[1][1]));
      await H.ruhe(3);
      GAME.shot();
      GG.arm(null);
    });
    for (const f of GG.funktionen())
      await oft(
        'Fenster ' + f.name,
        async () => {
          const g = GG.funktionen().find(q => q.id === f.id);
          if (!g) return;
          g.tu();
          await H.ruhe(2);
          await H.lande();
          GAME.shot();
          for (let k = 0; k < 4 && (H.fensterDa().length || GG.fenster); k++) {
            H.taste('Escape');
            await H.ruhe(1);
            if (HUD.open) HUD.setMenu(false);
          }
          if (GG.werkzeugAn(f.id)) GG.tue(f.id);
          GG.waehle(null);
          if (GG.ansichtNow() !== 'vogel') GG.ansicht('vogel');
          await H.lande();
        },
        5
      );
    await oft('zu Fuß und zurück', async () => {
      GG.ansicht('fuss');
      await H.lande();
      for (let i = 0; i < 6; i++) GAME.step(0.05, 1);
      GAME.shot();
      GG.ansicht('vogel');
      await H.lande();
    });
    await oft('Plan und zurück', async () => {
      GG.ansicht('plan');
      await H.lande();
      GAME.shot();
      GG.ansicht('vogel');
      await H.lande();
    });
    await oft(
      'Entwurf wechseln',
      async i => {
        GG.entwurf.zeige(i % 2 ? 'A' : 'B');
        await H.ruhe(2);
      },
      8
    );
    await oft('Planer verlassen und wieder hinein', async () => {
      GBAU.exit();
      await H.ruhe(3);
      GAME.shot();
      KERN.scenario('gartenbau').run();
      await H.ruhe(4);
      await H.lande();
      if (window.GGNEU) GGNEU.zu();
    });
  };

  H.speicher = () => (performance.memory ? Math.round(performance.memory.usedJSHeapSize / 1e6) + ' MB' : '');
  H.zeilen = [];
  H.lauf = async (teil, wahl = '1/1', minuten = 14, sag = null) => {
    const t0 = Date.now(),
      zeile = t => {
        H.zeilen.push(t);
        if (sag) sag(t);
      };
    let raus = {};
    try {
      raus =
        (await TEILE[teil]({ wahl: String(wahl), zeile, reicht: () => (Date.now() - t0) / 60000 < minuten })) || {};
    } catch (e) {
      H.fund('Der Test selbst ist abgebrochen', String(e.stack || e).slice(0, 900));
    }
    return {
      teil,
      wahl,
      n: H.n,
      sek: Math.round((Date.now() - t0) / 1000),
      funde: H.funde,
      teuer: H.teuer.sort((a, b) => b[0] - a[0]).slice(0, 20),
      karten: H.karten.length,
      ...raus,
    };
  };
  H.TEILE = TEILE;
})();
