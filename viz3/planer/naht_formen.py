"""Seam list of the package „formen“ (shaping the ground, docs/planer/formen.md): see naht.py for what the names mean."""

DAZU = {
    'grund/formen/formen_boden.js': 'grund/welt/gelaende.js',
    'grund/formen/formen_mit.js': 'grund/welt/linien.js',
    'grund/formen/formen_plan.js': 'gg/gg_masse.js',
}
TEXT = {
    # level areas and hollows are things of the catalogue
    'gbau/gb_mehr.js': [
        ("import { TIERE2 } from './gb_mehr_tierchen.js';", "import { ERDE } from '../grund/formen/formen_typen.js';\nimport { TIERE2 } from './gb_mehr_tierchen.js';"),
        ('  L.push(TIERE2);', '  L.push(ERDE);\n  L.push(TIERE2);'),
    ],
    # the ground takes its shape before anything is laid on it
    'gbau/gb_3d.js': [
        # the cover of a way is cut along its steps, that of a place where a stair is cut into it (grund/formen/formen_belag.js)
        ("    for (const e of L.own) {\n      if (e.m.startsWith('teich_')) {\n", "    for (const e of L.own) {\n      FORMENBELAG.lege(L, e, toSite, FORMEN.K, FORMEN.nr);\n      if (e.m.startsWith('teich_')) {\n"),
        ("            const q = toSite(r, b[i * 3], -b[i * 3 + 2]);\n            p.setY(i, b[i * 3 + 1] + (e.m === 'gruen'", "            const q = FORMENBELAG.ort(e, i) || toSite(r, b[i * 3], -b[i * 3 + 2]);\n            p.setY(i, b[i * 3 + 1] + (e.m === 'gruen'"),
        ("import { GBKAT } from './gb_katalog.js';", "import { FORMEN } from '../grund/formen/formen_boden.js';\nimport { FORMENBELAG } from '../grund/formen/formen_belag.js';\nimport { DURCHGANG } from '../grund/welt/durchgang.js';\nimport { GBKAT } from './gb_katalog.js';"),
        ('    let changed = gestiegen;\n', '    let changed = gestiegen;\n    if (FORMEN.setze(items)) changed = HUB = true;\n    if (DURCHGANG.setze(items)) changed = true;\n'),
        ('    hidden = !v;\n', '    hidden = !v;\n    if (FORMEN.zeige(!hidden)) HUB = true;\n    DURCHGANG.zeige(!hidden);\n'),
        ('    if (hidden) return 0;\n    let n = 0;\n', '    if (hidden) return 0;\n    if (FORMEN.ohne(jahrWeg)) HUB = true;\n    DURCHGANG.ohne(jahrWeg);\n    heben();\n    let n = 0;\n'),
        ("    L.gz = it.typ === 'huegel-frei' ? GBHUEGEL3D.unter(it) : boden(it);", '    L.gz = FORMEN.stand(it) ?? boden(it);'),
        # a mound is the ground itself here: its skin shows only while it is carried about
        ('      m.receiveShadow = !glass && !wire;\n', "      m.receiveShadow = !glass && !wire;\n      if (e.m === 'hg_haut') m.visible = false;\n"),
    ],
    # two level places that meet lie on one height: theirs is kept to the centimetre, not to five (formen_typen.js: hteile)
    'gbau/gb_katalog.js': [
        ('    r.h = Math.round(r.h * 20) / 20;\n', '    r.h = Math.round(r.h * (T.hteile || 20)) / (T.hteile || 20);\n'),
    ],
    'gbau/gb_huegel_3d.js': [
        ("    if (L.it.typ !== 'huegel-frei') return false;", "    if (window.FORMEN || L.it.typ !== 'huegel-frei') return false; // (the mounds of the planner: grund/formen)"),
    ],
    # pebbles, twigs and clover near the eye are worked out once for each square metre: on ground of another shape again
    'render/nah.js': [
        ("'|' + (E ? E.jetzt().n : 0);\n    if (BODEN && BODEN.sig === sig)", "'|' + (E ? E.jetzt().n : 0) + '|' + (window.FORMEN ? window.FORMEN.nr : 0);\n    if (BODEN && BODEN.sig === sig)"),
    ],
    # the shade at the foot of houses, trees and planned trees lies on the ground: on ground of another shape it is laid again
    'gbau/gb_echt.js': [
        ('        t = tag();\n      if (HEUTE.mesh && site === HEUTE.site', '        t = tag();\n      if (HEUTE.nr !== window.FORMEN.nr) HEUTE.site = null;\n      HEUTE.nr = window.FORMEN.nr;\n      if (HEUTE.mesh && site === HEUTE.site'),
        ('      const key = JSON.stringify(L.map(q => [q.x, q.y, +q.r', '      const key = window.FORMEN.nr + JSON.stringify(L.map(q => [q.x, q.y, +q.r'),
    ],
    'gbau/gb_modus.js': [
        ('<label>Höhe</label><span><input type="number" data-num="h"', '<label>${T.hWort || \'Höhe\'}</label><span><input type="number" data-num="h"'),
    ],
    # … on the shelves: a group of their own beside fences and walls
    # soil that comes or goes by lorry costs something, estimated (docs/planer/formen.md); what is dug in the own garden stays free; steps of concrete and oak by the metre
    'gbau/gb_liste.js': [
        ("        ['Füllboden', 0, false],\n", "        ['Füllboden anliefern', 18, false],\n        ['Boden abfahren', 40, false],\n        ['Blockstufen Beton', 95, false],\n        ['Eichenbalken 16', 36, true],\n        ['Eichenbohlen 4', 14, true],\n        ['Geländer aus Stahl', 190, false],\n        ['Geländer aus Lärche', 75, true],\n        ['Handlauf aus Stahl', 95, false],\n        ['Handlauf aus Lärche', 38, true],\n        ['Füllboden', 0, false],\n"),
    ],
    'gg/gg_ordnung.js': [
        # the contour lines have their place among the tools (grund/formen/formen_plan.js)
        ("    messen: {\n      s: 'pruefen',\n", "    hoehenlinien: {\n      s: 'pruefen',\n      r: 12,\n      name: 'Höhenlinien',\n      satz: 'Wie hoch der Boden liegt',\n      such: 'hoehe hang gelaende relief steigung gefaelle',\n      bild: '<path d=\"M1.5 12.500c3-1 3.500-4.500 6.500-4.500s3 2.500 6.500 1.500M1.5 9c2.500-1 3-5.500 6.500-5.500S11 6.500 14.500 5.500M5 13.500c1-1.500 1.700-2 3-2s2 .8 3.500.8\"/>',\n    },\n    messen: {\n      s: 'pruefen',\n"),
        ("      grenzen: 'Zaun, Hecke, Mauer',\n    },", "      grenzen: 'Zaun, Hecke, Mauer',\n      boden: 'Boden formen',\n    },"),
    ],
    'gg/gg_familie.js': [
        # the terrace and the sleeper steps of before reckon with a slope of their own: those that take the land as it is have their place
        ("    trockenmauer: 'mauer-frei:trocken',\n", "    trockenmauer: 'mauer-frei:trocken',\n    hangterrasse: 'boden-eben:terrasse',\n    schwellenstufen: 'boden-stufen:holz',\n"),
        ("    [\n      'huegel',\n      'Hügel',\n      'wege/grenzen',", "    [\n      'terrasse-hang',\n      'Terrasse im Hang',\n      'wege/boden',\n      'Eben, gepflastert und von Mauern gehalten',\n      'boden-eben:terrasse boden-eben:terrasse-holz boden-eben:terrasse-kies',\n    ],\n    [\n      'ebene',\n      'Ebene Fläche',\n      'wege/boden',\n      'Der Hang wird eben, für Terrasse, Laube, Wiese',\n      'boden-eben:boeschung boden-eben:mauer-unten boden-eben:mauer-oben boden-eben:mauer',\n    ],\n    [\n      'stufen-hang',\n      'Stufen',\n      'wege/boden',\n      'So viele, wie der Hang braucht',\n      'boden-stufen:stein boden-stufen:beton boden-stufen:holz boden-stufen:mauer',\n    ],\n    ['mulde', 'Mulde', 'wege/boden', 'Sammelt den Regen vom Dach', 'boden-mulde:eben boden-mulde:weich'],\n    [\n      'huegel',\n      'Hügel',\n      'wege/boden',"),
        ("      'huegel-frei:rasen=Rasen|huegel-frei:wiese=Blüten|huegel-frei:beet=Stauden',", "      'huegel-frei:rasen=Rasen|huegel-frei:wiese=Blüten|huegel-frei:beet=Stauden',\n      'boden-eben:boeschung=Mit Böschung|boden-eben:mauer-unten=Mauer zum Tal|boden-eben:mauer-oben=In den Hang|boden-eben:mauer=Mauer rundum',\n      'boden-eben:terrasse=Naturstein|boden-eben:terrasse-holz=Holzdeck|boden-eben:terrasse-kies=Kies',\n      'boden-mulde:eben=Regenmulde|boden-mulde:weich=Sanft',\n      'boden-stufen:stein=Naturstein|boden-stufen:beton=Beton|boden-stufen:holz=Holz und Kies|boden-stufen:mauer=Zwischen Mauern',"),
    ],
    # hedges of the packet are built again as its walls are; a fence on shaped ground is built anew, what stops a walker there goes along by itself (formen_mit.js)
    # what stops a walker along a wall, a hedge, a fence follows the land in pieces of three metres, not only from corner to corner
    'grund/welt/haus_rein.js': [
        ("  const mauer = (L, breite, boden, hoehe, was = 'mauer') =>\n    L.slice(1).map((b, i) => {\n", "  const kurz = L => L.flatMap((b, i) => {\n    const a = L[i - 1] || b,\n      n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 3 - 1e-9));\n    return i ? Array.from({ length: n }, (_, k) => [a[0] + ((b[0] - a[0]) * (k + 1)) / n, a[1] + ((b[1] - a[1]) * (k + 1)) / n]) : [b];\n  });\n  const mauer = (L0, breite, boden, hoehe, was = 'mauer', L = kurz(L0)) =>\n    L.slice(1).map((b, i) => {\n"),
    ],
    # the trees of the packet stand on the land: put elsewhere they go up and down with it, made larger they grow from their foot, and a shaped ground takes them along
    'gbau/gb_bestand.js': [
        ('      o = BAUM0[idx] || null;\n    for (const [im, i] of R.inst) {\n', '''      o = BAUM0[idx] || null,
      // the land under its foot as it was built, the ground under its foot now (grund/formen)
      z0 = o && window.FORMEN ? window.FORMEN.grund(o[0], o[1]) : 0,
      hub = o && window.FORMEN && !NEUM.has(idx) ? window.FORMEN.hoehe(o[0] + (d ? d[0] : 0), o[1] + (d ? d[1] : 0)) - z0 : 0;
    for (const [im, i] of R.inst) {
'''),
        ("        e[13] *= f[1];\n", '        e[13] = z0 + (e[13] - z0) * f[1];\n'),
        ("        if (NEUM.has(idx)) e[13] = GBBAUMART.boden(e[12], -e[14]) - 0.03; // v27-arten: up and down the slopes\n      }\n", "        if (NEUM.has(idx)) e[13] = GBBAUMART.boden(e[12], -e[14]) - 0.03; // v27-arten: up and down the slopes\n      }\n      e[13] += hub;\n"),
        ('      if (!c0) C0.set(idx, (c0 = e.slice(0, 4)));\n', '      if (!c0) C0.set(idx, (c0 = e.slice(0, 6)));\n'),
        ('      e[3] = my + rad + dy;\n      sperre(e, 7, weg);\n', '''      e[3] = my + rad + dy;
      if (!NEUM.has(idx) && window.FORMEN && c0.length > 4) {
        e[4] = c0[4] + hub;
        e[5] = c0[5] + hub;
      }
      sperre(e, 7, weg);
'''),
        ('  function baumSetzen(idx, weg) {\n', '''  // the ground was shaped in these boxes: the trees there go along
  function nachForm(K) {
    const drin = (x, y) => K.some(k => x > k[0] - 0.5 && x < k[1] + 0.5 && y > k[2] - 0.5 && y < k[3] + 0.5);
    for (const idx of window.BAUMREG ? [...window.BAUMREG.keys()] : []) {
      const t = NEUM.has(idx) ? NEUB.get(idx) : null,
        o = BAUM0[idx],
        d = RUECK.get(idx) || [0, 0];
      if (t && drin(t.x, t.y)) neuStellen(idx, t);
      else if (!t && o && drin(o[0] + d[0], o[1] + d[1])) baumZeigen(idx);
    }
    kugeln();
    rebuildGrids();
  }
  function baumSetzen(idx, weg) {
'''),
        ('    luft, // natur-innen\n    grund,\n', '    luft, // natur-innen\n    nachForm,\n    grund,\n'),
    ],
    'gbau/gb_strauch.js': [
        ('      NULL.copy(M[k]);\n', '      NULL.copy(M[k]);\n      if (window.FORMEN) NULL.elements[13] += window.FORMEN.hub(NULL.elements[12], -NULL.elements[14]);\n'),
        ('      if (s.phase === undefined) s.phase = c[7] ?? null;\n', '''      if (s.phase === undefined) s.phase = c[7] ?? null;
      if (window.FORMEN) {
        if (!s.z0) s.z0 = [c[4], c[5]];
        const h = window.FORMEN.hub((c[0] + c[1]) / 2, (c[2] + c[3]) / 2);
        c[4] = s.z0[0] + h;
        c[5] = s.z0[1] + h;
      }
'''),
        ('  return { setze, erde, weg:', '''  // the ground was shaped in these boxes: the shrubs there go along
  function nachForm(K) {
    for (const s of STRAUCHREG) if (K.some(k => s.x > k[0] - 0.5 && s.x < k[1] + 0.5 && s.y > k[2] - 0.5 && s.y < k[3] + 0.5)) zeig(s, !AUS.has(s));
    markDirty(true);
  }
  return { setze, erde, nachForm, weg:'''),
    ],
    # leaves, petals and apples under the trees are laid down again
    'garden/baum_boden.js': [
        ('  return {\n    jetzt: () => ({\n      doy: S.tag,', '''  function neu() {
    const da = Object.keys(S.netze);
    if (!da.length) return;
    for (const n of da) {
      S.netze[n].im.removeFromParent();
      S.netze[n].im.dispose();
      delete S.netze[n];
    }
    for (const n of Object.keys(BAU)) BAU[n].da = false;
    setze(S.tag);
  }
  return {
    neu,
    jetzt: () => ({
      doy: S.tag,'''),
    ],
}
