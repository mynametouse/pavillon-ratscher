// v25-haerte: the parts of „alles einmal benutzen“ on the model without a browser – used by haerte.mjs
export const TEILE = {
  // every card of every shelf: set, dragged, turned, every button of its properties, deleted, undone, done again
  async karten({ H, wahl, zeile, reicht }) {
    const L = await H.regale(),
      O = H.plaetze(6);
    zeile(L.length + ' Karten; freie Plätze ' + JSON.stringify(O));
    if (!O.length) throw new Error('kein freier Platz im Garten gefunden');
    const kurz = /:kurz$/.test(wahl);
    wahl = wahl.replace(/:kurz$/, '');
    let M = L;
    if (/^typ=/.test(wahl)) {
      const W = wahl.slice(4).toLowerCase().split(',');
      M = L.filter(e => W.some(w => [e.fach, e.ort, e.gruppe, e.name].join(' ').toLowerCase().includes(w)));
    } else {
      const [i, n] = wahl.split('/').map(Number);
      M = L.filter((e, k) => k % n === i - 1);
    }
    const Z0 = H.zaehl();
    let k = 0;
    for (const e of M) {
      if (!reicht()) {
        zeile(`Zeit um: ${k} von ${M.length} Karten`);
        break;
      }
      const t = Date.now(),
        f = H.funde.length,
        n = H.n;
      const K = await H.karte(e, O[k % O.length], { max: kurz ? 0 : 90 });
      k++;
      zeile(
        `${k}/${M.length} ${[e.fach, e.ort, e.gruppe, e.name].filter(Boolean).join(' / ')} · ${K ? K.art + (K.gesetzt != null ? ' · gesetzt ' + K.gesetzt : '') + (K.zug ? ' · Ziehen: ' + K.zug : '') + (K.dreh ? ' · Drehen: ' + K.dreh : '') : ''} · ${H.n - n} Handlungen · ${Math.round((Date.now() - t) / 100) / 10} s${H.funde.length > f ? ' · FUNDE ' + (H.funde.length - f) : ''}`
      );
    }
    const Z1 = H.zaehl();
    zeile('lebt vorher  ' + JSON.stringify(Z0) + '\nlebt nachher ' + JSON.stringify(Z1));
    return { karten: k, vonAllen: M.length, vorher: Z0, nachher: Z1 };
  },
};

// ---------------------------------------------------------------- chance, the same every time (mulberry32) ----------------------------------------------------------------
export function wuerfel(saat) {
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
TEILE.zufall = async ({ H, wahl, zeile, reicht }) => {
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
      c.click();
      await H.ruhe(1);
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
      if (R.f() < 0.5) i.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }));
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
  const Z0 = H.zaehl();
  let n = 0,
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
    if (!GG.on) {
      H.fund('Der Planer ist aus', 'Schritt ' + n);
      await H.neuAnfang();
    }
    // now and then one step back and forth: the plan is what it was
    if (n % 6 === 0 && H.stand() !== vor && H.q('#ggtop [data-gg=undo]') && !H.q('#ggtop [data-gg=undo]').disabled) {
      const jetzt = H.stand();
      GG.verlauf.zurueck();
      await H.ruhe(1);
      GG.verlauf.vor();
      await H.ruhe(1);
      if (H.stand() !== jetzt)
        H.fund('zurück und wieder vor ergibt einen anderen Plan', 'Schritt ' + n + ' (' + a + ')');
    }
    // every fiftieth: does Esc clear the table?
    if (n % 50 === 0) await H.esc('Zufall, Schritt ' + n);
    // a new sheet before the plan gets too full to say anything
    if (n % 220 === 0 || GBAU.state.items.length > 45) {
      await H.esc('Zufall, Schritt ' + n);
      await H.neuAnfang(R.aus(O));
      H.tu('— leeres Blatt —');
    }
    if (Date.now() - zuletzt > 60000) {
      zuletzt = Date.now();
      zeile(
        `Schritt ${n}, ${H.n} Handlungen, ${GBAU.state.items.length} Dinge, ${H.funde.length} Funde, ${Math.round(process.memoryUsage().rss / 1e6)} MB`
      );
    }
  }
  await H.neuAnfang();
  await H.ruhe(4);
  const Z1 = H.zaehl();
  zeile(`Saat ${saat}: ${n} Schritte ${JSON.stringify(zaehler)}`);
  zeile('lebt vorher  ' + JSON.stringify(Z0) + '\nlebt nachher ' + JSON.stringify(Z1));
  return { saat, schritte: n, vorher: Z0, nachher: Z1 };
};

// every tool and window: opened from „Werkzeuge“, every button in it once, closed with Esc; the views, the seasons, the hours, on foot and back
TEILE.wechsel = async ({ H, wahl, zeile }) => {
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
