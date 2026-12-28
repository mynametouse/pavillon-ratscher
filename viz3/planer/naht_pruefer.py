"""Package M (pruefer): what somebody new stumbles over in the 3D garden. The same names as in naht.py (TEXT, SEITE, WORTE …), added after them; how it works stands there.
What was found, where, and who takes it: docs/planer/pruefer.md."""

DAZU = {'grund/ablage/zurueck.js': 'boot/report.js'}
TEXT = {
    # „Auf eine Hauswand klicken“: a lamp, a flower box, a wreath found no wall of the property's own houses, and none further away than 26 m – the picture from above stands further off
    'gg/gg_dinge_wand.js': [
        ("  // the houses a ray passes on its first 26 metres: what to look at more closely\n", '''  // the houses of the property where they stand now: their group, their outline against the clock, the box round it
  const eigene = () =>
    window.GRUNDSTUECK.bestand.flatMap(d => {
      const H = d.typ === 'haus' && window.HEUTE.get(d.id);
      if (!H || !da(H.root)) return [];
      const F = d.grundriss.map(q => BUILD[d.id].tf(q[0], q[1])),
        rum = F.reduce((s, a, i) => s + a[0] * F[(i + 1) % F.length][1] - F[(i + 1) % F.length][0] * a[1], 0),
        [x, y] = [0, 1].map(k => [Math.min(...F.map(q => q[k])), Math.max(...F.map(q => q[k]))]);
      return [
        {
          root: H.root,
          F: rum < 0 ? F.reverse() : F,
          r: { c: [(x[0] + x[1]) / 2, (y[0] + y[1]) / 2], az: 90, hx: (x[1] - x[0]) / 2, hy: (y[1] - y[0]) / 2 },
        },
      ];
    });
  // the houses a ray passes: what to look at more closely
'''),
        ('      for (let t = 0.5; t < 26; t += 0.6)', '      for (let t = 0.5; t < 220; t += 0.6)'),
        ("    for (const l of GB3D.LIVE.values()) {\n      const I = l.B.innen;\n      if (!I || !I.raum || !I.raum.tuer", "    for (const e of eigene()) if (nah(e.r)) L.push(e.root);\n    for (const l of GB3D.LIVE.values()) {\n      const I = l.B.innen;\n      if (!I || !I.raum || !I.raum.tuer"),
        ("    if (L.some(g => g.name === 'garage-alt')) rund(rectCorners(GRASS.platz()));\n", '''    for (const { root, F } of eigene())
      if (L.includes(root))
        F.forEach((a, i) => {
          const b = F[(i + 1) % F.length],
            l = Math.hypot(b[0] - a[0], b[1] - a[1]);
          if (l > 0.1) W.push({ a, b, n: [(b[1] - a[1]) / l, -(b[0] - a[0]) / l] });
        });
'''),
        ('    rc.far = 26;\n', '    rc.far = 220;\n'),
    ],
    # a house is called with its article („überschneidet sich mit dem Haus“), and what stands on it is said once: by the rule for buildings, not as a small thing of today, too;
    # what hangs on its wall is meant to
    'gbau/gb_regeln.js': [
        ('export const GBREGELN = (() => {\n', """export const GBREGELN = (() => {
  const wem = b => (b.g === 'f' ? 'der ' : b.g ? 'dem ' : '') + b.name,
    wer = b => ({ f: 'die ', m: 'der ', n: 'das ' }[b.g] || '') + b.name;
"""),
        ("überschneidet sich mit ${b.name === 'Pavillon' ? 'dem geplanten Pavillon' : b.name}.", 'überschneidet sich mit ${wem(b)}.'),
        ('m neben ${b.name}.`', 'm neben ${wem(b)}.`'),
        ('m neben ${b.name} – Funkenflug bedenken.', 'm neben ${wem(b)} – Funkenflug bedenken.'),
        ('.map(b => ({ name: b.name, d: polyDist(foot, b.foot) })),', '.map(b => ({ name: wem(b), d: polyDist(foot, b.foot) })),'),
        ('Vor der Tür von „${nm}“ steht ${b.name}.', 'Vor der Tür von „${nm}“ steht ${wer(b)}.'),
    ],
    # „Laufwege: So würde man laufen“ asked for the gate and the doors of the other garden and came to nothing: here the gate, the doors, the ways and the water of the packet
    'gg/gg_pfade_plan.js': [
        ('      if (!NOPATH.value) wege.push(...PATHS);', '      for (const d of safe(() => GBBEST.dinge(), [])) {', '''      const { tor } = window.SITE.ankunft || {};
      wege.push(...window.SITE.wege);
      if (tor) hinzu('tor', 'Tor', 'tor', tor[0], tor[1]);
      for (const b of S.buildings || []) {
        const G = window.HAEUSER.dinge.get(b.key);
        if (!G) continue;
        const B = BUILD[b.key],
          art = /^(Garage|Werkstatt)$/.test(b.name) ? 'werk' : /^(Carport|Schuppen|Scheune)$/.test(b.name) ? 'holz' : b.name === 'Gewächshaus' ? 'beet' : 'haus'; // prettier-ignore
        (G.userData.tueren || []).slice(0, 3).forEach((t, i) => {
          // one step before the door, also when the house was moved in the draft
          const w = (t.az * Math.PI) / 180,
            q = [t.x + Math.sin(w) * 0.9, t.y + Math.cos(w) * 0.9],
            [x, y] = B && B.tf ? B.tf(q[0], q[1]) : q;
          hinzu(b.key + ':' + i, t.art === 'terrasse' ? 'Terrassentür' : b.name, art, x, y, art === 'haus' ? 1.6 : 1);
        });
      }
'''),
        ('    const z = LAGE.nach(2, 2);', '    const z = window.SITE.mitte;'),
        ('STREAM.inDitch(x, y, 0.1) && !STREAM.onBridge(x, y),', 'window.SITE.wasser(x, y) <= 0,'),
        ('Math.max(0, 1 - Math.abs(STREAM.across(x, y)) / 3.5)', 'Math.max(0, 1 - window.SITE.wasser(x, y) / 3.5)'),
    ],
    # the whole garden in the picture, a narrow one of 170 m² and a wide one of a hectare: both views had the size of the other garden (32 × 86 m) as their measure
    'game/camera.js': [
        ('LATE.RATSCHER.ready ? 9000 : 170);', 'LATE.RATSCHER.ready ? 9000 : Math.max(170, 2.2 * WEITE));'),
        ('LATE.RATSCHER.ready ? 420 : 70);', 'LATE.RATSCHER.ready ? 420 : Math.max(70, 1.4 * WEITE));'),
        ('export const TOPMAX = ', '''const WEITE = (F => Math.hypot(...[0, 1].map(k => Math.max(...F.map(q => q[k])) - Math.min(...F.map(q => q[k])))))(window.SITE.garden);
export const TOPMAX = '''),
    ],
    # „Zu Fuß“ for the first time: before the own house (grund/pruefer/erster_blick.js), not two metres east and six south of the packet's origin, whatever stands there
    'game/walkable.js': [
        ('  x: 2,\n  y: -6,\n  feet: 0,\n  vz: 0,\n  yaw: 0,\n', '  x: window.SITE.start.pos[0],\n  y: window.SITE.start.pos[1],\n  feet: 0,\n  vz: 0,\n  yaw: window.SITE.start.yaw,\n'),
    ],
    'gg/gg_rahmen.js': [
        ('      bx = [-14, 18],\n      by = [-46, 40],\n      vw = Math.max(160, W - L - R),', '''      [bx, by] = [0, 1].map(k => {
        const F = window.SITE.garden.map(q => q[k]);
        return [Math.min(...F) - 2, Math.max(...F) + 2];
      }),
      vw = Math.max(160, W - L - R),'''),
        ('((bx[1] - bx[0]) * H) / vw) * 1.04, 168);', '((bx[1] - bx[0]) * H) / vw) * 1.04, 900);'),
    ],
    'gg/gg_ansicht_rein.js': [
        ('        168 / Math.max(1, H)\n', '        900 / Math.max(1, H)\n'),
        ('  const R_GANZ = 68,\n', '''  // how far away the garden fills what the panels leave free of the picture (44.6° high), seen from az, el; and where one looks then: beside its middle
  function vogelGanz(g, c, az, el) {
    const R = Object.assign({ l: 0, r: 0, t: 0, b: 0 }, c.rand || {}),
      W = Math.max(320, c.W || 1280),
      H = Math.max(240, c.H || 631),
      a = (az * Math.PI) / 180,
      e = (el * Math.PI) / 180,
      t = Math.tan((44.6 * Math.PI) / 360),
      quer = (g.w * Math.abs(Math.cos(a)) + g.h * Math.abs(Math.sin(a))) / 2,
      tief = (g.w * Math.abs(Math.sin(a)) + g.h * Math.abs(Math.cos(a))) / 2,
      r = clamp(
        tief * Math.cos(e) * 0.7 + Math.max(quer / ((t * Math.max(240, W - R.l - R.r)) / H), (tief * Math.sin(e)) / ((t * Math.max(200, H - R.t - R.b)) / H)),
        22,
        c.orbmax || 70
      ),
      s = (((R.l - R.r) / 2) * 2 * r * t) / H;
    return { r, x: g.cx + Math.cos(a) * s, y: g.cy - Math.sin(a) * s };
  }
  const R_GANZ = 68,
'''),
        ("      const far = P.r >= 0.85 * Math.min(c.orbmax, R_GANZ),\n        mid = Math.hypot(P.tgt[0] - c.garten.cx, P.tgt[1] - c.garten.cy) < 14;", "      const far = P.r >= 0.85 * vogelGanz(c.garten, c, P.az, P.el).r,\n        mid = Math.hypot(P.tgt[0] - c.garten.cx, P.tgt[1] - c.garten.cy) < 0.4 * P.r;"),
        ('''    const ganz = () => ({
      mode: 'orbit',
      tgt: [g.cx, g.cy, z(g.cx, g.cy) + 1],
      r: Math.min(rmax, R_GANZ),
      az: norm(eig.az ?? azG),
      el: eig.el ?? EL_GANZ,
      ganz: true,
    });
''', '''    const ganz = () => {
      const az = norm(eig.az ?? azG),
        el = eig.el ?? EL_GANZ,
        V = vogelGanz(g, c, az, el);
      return { mode: 'orbit', tgt: [V.x, V.y, z(g.cx, g.cy) + 1], r: V.r, az, el, ganz: true };
    };
'''),
    ],
    'boot/laden_bild.js': [('Dorf, Bach und Hügel werden aufgestellt …', 'Nachbarhäuser, Bäume und Hügel werden aufgestellt …')],
    # the welcome comes when the pictures are there; who has begun by then is not interrupted
    'gg/gg_neu.js': [
        ('      let n = 0;\n      const t = setInterval(() => {\n        if (!GG.on || ++n > 60) return clearInterval(t);\n',
         "      let n = 0,\n        schon = false;\n      addEventListener('pointerdown', () => (schon = true), { once: true, capture: true });\n      const t = setInterval(() => {\n        if (!GG.on || schon || ++n > 60) return clearInterval(t);\n"),
    ],
    # „Genießen“ from above: not at the gate, which looks at the street and the wall of the house, but in the garden, with what is planned before one's eyes
    'gg/gg_geniessen.js': [('    if (S.an) return true;\n    if (!g || HUD.open', '''    if (S.an) return true;
    clearInterval(S.wart);
    // a garden still being laid ends with its view from above, which would throw one out again: one goes in when it stands, unless something else is clicked first
    if (window.GGFERTIG && window.GGFERTIG.stand.laeuft) {
      S.wart = setInterval(() => window.GGFERTIG.stand.laeuft || start(), 150);
      addEventListener('pointerdown', () => clearInterval(S.wart), { once: true, capture: true });
      return false;
    }
    if (!g || HUD.open'''), ('      A = GGRUNDREIN.ankommen(W, { weg: HEREIN }),\n      k = A.kam(1),\n      q = GGANSICHT.platz(k.p[0], k.p[1]),\n      p = q && q.ok ? [q.x, q.y] : [k.p[0], k.p[1]],\n', '''      A = window.SITE.start,
      N = W.dinge.filter(d => !d.heute),
      c = [0, 1].map(k => N.map(d => (k ? d.y : d.x)).sort((a, b) => a - b)[N.length >> 1]), // the middle of what is planned
      fern = N.length ? Math.hypot(A.pos[0] - c[0], A.pos[1] - c[1]) : 0,
      o = fern > 13 ? c.map((v, k) => v + ((A.pos[k] - v) * 9) / fern) : A.pos,
      q = GGANSICHT.platz(o[0], o[1]),
      p = q && q.ok ? [q.x, q.y] : o,
'''), ('yaw: R.blick(p, R.kompass(k.p, k.b), D, zu) };', 'yaw: R.blick(p, N.length ? (Math.atan2(c[0] - p[0], c[1] - p[1]) * 180) / Math.PI : A.yaw, D, zu) };')],
    # a garage there may be or not, a word about a key nobody has asked for; a group with one table in it
    'gg/gg_ideen.js': [
        ("}. ${idee.best && idee.best.garage ? 'Die Platte der Garage bleibt.' : 'Die Garage bleibt auf ihrer Platte.'}`;", '}.`;'),
        ("'Stichwörter genügen (Sauna, Gemüse, Kinder, wenig Arbeit …) – mit KI-Schlüssel gehen nur der Wunsch und die Namen aus dem Katalog hinaus.'", "'Stichwörter genügen, zum Beispiel: Sauna, Gemüse, Kinder, wenig Arbeit.'"),
    ],
    'gg/gg_ordnung.js': [("'ws-packtisch': 'technik/fertigung',", "'ws-packtisch': 'technik/werkstatt',")],
    # „Winter“ at ten past five showed the dark: who asks for a season and for no hour sees it by day
    'gg/gg_sonne.js': [('    setzeTag(GPSONNE.naechster(Z.heute.e0 + Math.floor(Z.heute.t / 1440), J.m, J.d));\n    Z.zeit = k;\n', '''    setzeTag(GPSONNE.naechster(Z.heute.e0 + Math.floor(Z.heute.t / 1440), J.m, J.d));
    const d = new Date(epochTag() * 864e5),
      L = GPSONNE.lauf({ y: d.getUTCFullYear(), m: d.getUTCMonth() + 1, d: d.getUTCDate() }),
      h = (((CLOCK.t % 1440) + 1440) % 1440) / 60;
    if (!Z.stunde && L.set !== null && L.rise !== null && (h > L.set - 1 || h < L.rise + 1)) setzeStunde(13);
    Z.zeit = k;
''')],
    'gbau/gb_modus.js': [
        ('        .filter(d => d && !d.weg && !d.fehlt && d.r)\n', "        .filter(d => d && !d.weg && !d.fehlt && d.r && d.art !== 'haus')\n"),
        # on a phone (the plain interface: modus/modus.js) one sees the whole garden first, the catalogue waits behind its arrow
        ('    U.el = el;\n    return el;\n', "    U.el = el;\n    if (innerWidth < 720) el.querySelector('[data-gb=\"fold\"]').click();\n    return el;\n"),
        ('  function view(v) {\n    const s = sel(),\n', '''  // the whole garden, its long side into the depth of the picture (the workplace frames it itself: gg/gg_ansicht_rein.js)
  function ganz() {
    const [x, y] = [0, 1].map(k => [Math.min(...window.SITE.garden.map(q => q[k])), Math.max(...window.SITE.garden.map(q => q[k]))]),
      lang = y[1] - y[0] > x[1] - x[0],
      [quer, tief] = lang ? [x[1] - x[0], y[1] - y[0]] : [y[1] - y[0], x[1] - x[0]],
      m = [(x[0] + x[1]) / 2, (y[0] + y[1]) / 2],
      hoch = 0.82 / 1.1; // the picture is 0.82 × the distance high (44.6°)
    P.tgt = [...m, KERN.ground(m[0], m[1]) + 1];
    P.az = lang ? 200 : 290;
    P.el = 50;
    P.r = 0.32 * tief + Math.max((quer * stage.clientHeight) / stage.clientWidth, 0.77 * tief) / hoch;
  }
  function view(v) {
    const s = sel(),
'''),
        ('      else if (fo) P.az = fo.az - 90 + 28;\n', '      else if (fo) P.az = fo.az - 90 + 28;\n      else ganz();\n'),
    ],
    'modus/modus.js': [("W.GBAU.enter(W.GG && W.GG.kommt && W.GG.kommt() ? '3d' : 'plan');", "W.GBAU.enter(W.innerWidth < 720 || (W.GG && W.GG.kommt && W.GG.kommt()) ? '3d' : 'plan');")],
}

SEITE = {
    # „Hilfe“ in the menu begins with what somebody new wants to know; the keys of the view one is in stand behind the „?“ at the bottom (gg/gg_rahmen.js)
    'menu.html': [
        ('Esc oder M: zurück ins Spiel', 'Esc oder M: zurück in den Garten'),
        # … and for who came out of the other garden the way back there (grund/ablage/zurueck.js shows it)
        ('<a class="mresume" href="./">Meine Gärten</a>', '<a class="mresume" href="./">Meine Gärten</a>\n          <a class="mresume" href="../" data-gp-zurueck hidden>Zurück zu Falkos Garten</a>'),
        ('Gehen, umschauen, benutzen', 'So planst du, gut zu wissen, Tasten'),
        ('          <button type="button" class="mtut" id="tutbtn2">', """          <section class="msec" aria-label="So planst du"><h3>So planst du</h3>
            <div class="mhelp"><dl>
              <dt>Umschauen</dt><dd>Unten: „Plan“ von oben, „Vogelblick“ schräg, „Zu Fuß“ mittendrin. Hinter dem „?“ stehen die Tasten dazu.</dd>
              <dt>Schnell anfangen</dt><dd>Links bei „Gärten“ und „Ecken“: eine Karte anklicken, und alles steht. Gefällt es dir nicht, nimmt <kbd>Strg</kbd> <kbd>Z</kbd> es zurück.</dd>
              <dt>Selbst setzen</dt><dd>Links aussuchen, dann in den Garten klicken. Ziehen verschiebt, <kbd>R</kbd> dreht, <kbd>Entf</kbd> löscht.</dd>
              <dt>Zeichnen</dt><dd>Wege, Beete, Hecken und Zäune mit gedrückter Maus ziehen, oder Punkt für Punkt klicken und am Ende doppelt.</dd>
              <dt>Prüfen</dt><dd>Oben steht, was es kostet und was der Berater dazu sagt. „Werkzeuge“ zeigt Sonne, Laufwege, Blüte und den Garten in zwanzig Jahren.</dd>
              <dt>Abend und Winter</dt><dd>Oben auf Tag und Uhrzeit klicken.</dd>
              <dt>Vergleichen</dt><dd>Das Plus neben den Entwürfen legt einen zweiten an. So probierst du etwas aus und verlierst nichts.</dd>
              <dt>Drucken</dt><dd>„Plan &amp; Listen“: der Plan mit Maßen, Material, Pflanzen und Einkauf.</dd>
            </dl></div></section>
          <section class="msec" aria-label="Gut zu wissen"><h3>Gut zu wissen</h3>
            <div class="mhelp"><dl>
              <dt>Gespeichert?</dt><dd>Ja, von selbst, aber nur in diesem Browser. „Garten teilen“ beim Plus neben den Entwürfen macht einen Link oder eine Datei daraus, für andere und für dein zweites Gerät.</dd>
              <dt>Wie genau?</dt><dd>Grenze, Häuser und Gelände kommen von den Ämtern, die Bäume aus dem Luftbild. Fenster, Türen und Farben sind angenommen. Miss nach, bevor du baust.</dd>
              <dt>Etwas steht falsch?</dt><dd>„Werkzeuge“, „Luftbild“: Haus, Baum oder Zaun an den richtigen Platz ziehen.</dd>
              <dt>Darf ich das bauen?</dt><dd>Der Berater nennt Regeln deines Landes als Hinweis. Sicher weiß es deine Gemeinde.</dd>
              <dt>Es ruckelt?</dt><dd>„Einstellungen“, „Grafik“: „Qualität“ auf „schnell“ stellen.</dd>
            </dl></div></section>
          <button type="button" class="mtut" id="tutbtn2">"""),
        ('<span>Spielzeit</span>', '<span>Uhr</span>'),
        ('<section class="msec" aria-label="Steuerung"><h3>Steuerung</h3>', '<section class="msec" aria-label="Zu Fuß"><h3>Zu Fuß</h3>'),
    ],
    # while the garden loads: its own plan (planer/laden.js), not the blurred beginning of a photo of the other garden that never gets sharp; the old bar („Modellansicht“,
    # „Phase 30 von 30“, „Losgehen“) does not flash up before the garden mode is there; the log of the start only offers itself when it takes long
    'header.html': [('#menu a.mresume { display: block;', """#ladebild { background: #e3e6d8; color: #23241f }
#ladebild img { inset: 0 0 auto; height: auto; -webkit-mask-image: linear-gradient(#000 calc(100% - 56px), transparent); mask-image: linear-gradient(#000 calc(100% - 56px), transparent) }
#ladebild::after { display: none }
#ladebild .lb-satz { text-shadow: none }
#ladebild .lb-satz span:not(.an) { transition: none }
#ladebild .lb-satz span.erst { animation-duration: 1ms }
#ladebild .lb-balken { background: rgba(35, 36, 31, .14); box-shadow: none }
#ladebild .lb-balken i { background: #4d7340 }
@media (prefers-color-scheme: dark) {
#ladebild { background: #161714; color: #e8e9e3 }
#ladebild .lb-balken { background: rgba(232, 233, 227, .18) }
#ladebild .lb-balken i { background: #8fbf7c }
}
.gp-laedt :is(.where, #hudtr, #orbithud) { visibility: hidden }
#lb-prot { visibility: hidden; animation: gp-spaet 0s 40s forwards }
@keyframes gp-spaet { to { visibility: visible } }
#menu a.mresume[hidden] { display: none !important }
#menu a.mresume { display: block;""")],
    'panel_3d.html': [('    <div id="ladebild" style="', '\n', '    <div id="ladebild">')],
}
