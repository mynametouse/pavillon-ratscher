"""Ready-made gardens that fit any property (docs/planer/entwuerfe.md): what the garden generator of viz3/src/gbau does otherwise on a plot the planner made
(viz3/src/grund/grund_ideen.js). The recipes themselves stay as they are; what is new stands in viz3/src/grund/entwuerfe/."""
TEXT = {
    'gbau/gb_ideen.js': [
        ("import { GBIDNATUR } from './gb_ideen_natur.js';\n", "import { GBIDNATUR } from './gb_ideen_natur.js';\nimport { ENTWLAGE } from '../grund/entwuerfe/entw_lage.js';\nimport { ENTWHANG } from '../grund/entwuerfe/entw_hang.js';\nimport { ENTWWAHL } from '../grund/entwuerfe/entw_wahl.js';\nimport { ENTWWORTE } from '../grund/entwuerfe/entw_worte.js';\nENTWWORTE.karten([...GBIDAT.GAERTEN, ...GBIDAT.GESTALT]);\n"),
        ("${dl > 20 ? ', ' + de(dl, 0) + ' m vom Feldweg' : ''}", "${dl > 20 ? ', ' + de(dl, 0) + (L.site.belag ? ' m von der Straße' : ' m vom Feldweg') : ''}"),
        # its text says what is there, not what one garden had
        ("      text: (G ? G.text + ' ' : '') + saetze", "      text: (G ? (W.L.site.belag ? ENTWWORTE.anfang(G.id, W) : G.text) + ' ' : '') + saetze"),
        # on a slope the flatter place is the better one, and what stands gets level ground
        ("    sonne(L, site);\n    L.tor", "    sonne(L, site);\n    if (site.boden) L.hang = ENTWLAGE.hang(L, site);\n    L.tor"),
        ("          const w = q.wert ? q.wert(x, y, az, k) : 0;\n", "          const w = (q.wert ? q.wert(x, y, az, k) : 0) - (L.hang ? 5 * L.hang[k] : 0);\n"),
        ("    return {\n      v: 1,\n      name: nameVon(W, thema),\n", "    const eben = ENTWHANG.ebenen(W.items, site, bau);\n    if (eben.length && GBKAT.typ('boden-eben')) W.items.unshift(...eben);\n    return {\n      v: 1,\n      eben: eben.length ? eben : undefined,\n      name: nameVon(W, thema),\n"),
        # every ready-made garden is looked at before it is shown; the next seed is asked where it does not fit
        ("  function* lauf(opt = {}) {\n",
         """  function* lauf(opt = {}) {
    const q = opt._q || (quelle ? quelle() || {} : {}),
      site = opt.site || q.site,
      db = opt.db || q.db || null;
    if (!opt.gestalt || opt.roh || !site || !site.belag) return yield* lauf1(opt);
    const folge = opt.folge && (L => opt.folge([...L, 'geprüft'])); // (each drawing is looked at once more)
    return yield* ENTWWAHL.lauf({ ...opt, folge, site, db: ENTWLAGE.recht(db, site.land) }, { lauf: lauf1, lies, bau, pruefe, summe, dinge: () => dinge, uhr: opt.uhr || (() => (typeof performance !== 'undefined' ? performance.now() : 0)) });
  }
  function* lauf1(opt = {}) {
"""),
        # a small garden has its own list of pieces
        ("    const liste = G\n", "    const liste = (l => (W.organ && site.belag ? NAT.EW.kleinListe(W, l) : l))(G\n"),
        ("      : stueckListe(themen, dichte, W.muss, W.ohne, R, opt.stuecke || []);\n    let knapp = false;\n", "      : stueckListe(themen, dichte, W.muss, W.ohne, R, opt.stuecke || []));\n    let knapp = false;\n"),
        # what is paved today, and how wide the ways of today are
        ("        for (const w of wege) dw = Math.min(dw, lineDist(x, y, w));\n",
         """        for (const w of site.wege ? [] : wege) dw = Math.min(dw, lineDist(x, y, w));
        for (const w of site.wege || []) dw = Math.min(dw, Math.max(0, lineDist(x, y, w.L) - w.b / 2) + 0.8);
        for (const q of site.belag || []) dw = Math.min(dw, (inP([x, y], q.P) ? 0 : edgeDist(x, y, q.P)) + 0.8);
"""),
        # the plan drawing: the yard, the terrace, the ways and the pond of today
        ("    for (const p of site.paths || [])\n      s += `<polyline",
         """    for (const q of site.belag || []) s += `<polygon points="${pts(q.P)}" fill="#d3cdc0"/>`;
    for (const w of site.wege || [])
      s += `<polyline points="${pts(w.L)}" fill="none" stroke="#d3cdc0" stroke-width="${w.b}" stroke-linejoin="round"/>`;
    for (const q of site.belag ? site.reserve || [] : [])
      s += `<polygon points="${pts(q.foot)}" fill="${FL_FARBE.teich}" stroke="#4d8fbd" stroke-width="0.15"/>`;
    for (const p of site.wege ? [] : site.paths || [])
      s += `<polyline"""),
        ("    for (const q of site.reserve || [])\n      s += `<polygon points=\"${pts(q.foot)}\" fill=\"none\"", "    for (const q of site.belag ? [] : site.reserve || [])\n      s += `<polygon points=\"${pts(q.foot)}\" fill=\"none\""),
        ("          ? `${WEGNAME_N[W.organ.weg.belag] || 'Der Weg'} schwingt vom Tor durch den ganzen Garten zur Werkstatt, schmalere Wege zweigen zu den Türen und Plätzen ab (${W.wegLang} m).`\n",
         "          ? NAT.EW.wegSatz(W)\n"),
    ],
    'gbau/gb_ideen_natur.js': [
        ("import { GBIDINSEL } from './gb_ideen_insel.js'; // v27-insel\n",
         "import { GBIDINSEL } from './gb_ideen_insel.js'; // v27-insel\nimport { ENTWSTUECKE } from '../grund/entwuerfe/entw_stuecke.js';\n"),
        # the terrace, the main path, the way in: of the planner's own (entw_stuecke.js)
        ("  function rueckgrat(W) {\n", "  function rueckgrat(W) {\n    if (W.L.site.belag) return EW.rueckgrat(W);\n"),
        ("  function zugang(W) {\n", "  function zugang(W) {\n    if (W.L.site.belag) return EW.zugang(W);\n"),
        # a side path leaves the new ways, those of today, the terrace or the gate
        ("    let r = N.suche(\n      E,\n      W.wege.map(k => k.L),\n      p,\n      { b, pfad: o.pfad ?? 0.8, max: o.max || 60 }\n    );\n",
         "    let r = (o.st === 'tuer' ? EW.suche : N.suche)(E, EW.quellen(W), p, { b, pfad: o.pfad ?? 0.8, max: o.max || 60 });\n"),
        ("    if (F.laenge(r) < 1.1 || !W.wege.length) return { da: true };\n    let v = W.wege[0],\n", "    const G = F.laenge(r),\n",
         "    if (F.laenge(r) < 1.1) return { da: true };\n    const v = EW.ab(W, r[0]);\n"),
        ("      g = N.gabel(E, v, r, {\n", "      g = (v ? (e, t, q, z) => N.gabel(e, t, q, z) : (e, t, q, z) => N.kurs(e, q, z))(E, v, r, {\n"),
        ("    if (!W.wege || !W.wege.length) return;\n    const Z = W.ziele", "    if (!W.wege) return;\n    const Z = W.ziele"),
        ("    if (!W.wege || !W.wege.length) return 0;\n    anschluss(W, true);\n", "    if (!W.wege) return 0;\n    anschluss(W, true);\n"),
        ("    for (const d of L.site.doors || []) {\n      if (d.key === 'werkstatt') continue;\n", "    const bp = (L.site.orte || [])", "    EW.tueren(W);\n"),
        # the ways of today lie there already
        ("    for (const k of W.wege) {\n      lang += F.laenge(k.L);\n", "    for (const k of W.wege) {\n      if (k.alt) continue;\n      lang += F.laenge(k.L);\n"),
        # they are paved, not trodden: no bed, no hedge on them
        ("        (weg || q.pfadOk ? 0 : BIT.WEG),\n", "        (weg || (q.pfadOk && !L.site.wege) ? 0 : BIT.WEG),\n"),
        ("        return E.klar(p[0], p[1]) >= o.b / 2 + 0.25 && k >= 0", "        if (L.site.wege && feld(W, 'dWeg', p[0], p[1]) < 1.1 + o.b / 2) return false;\n        return E.klar(p[0], p[1]) >= o.b / 2 + 0.25 && k >= 0"),
        ("  Object.assign(STUECK, Z2.STUECK, Z3.STUECK, Z4.STUECK, Z5.STUECK);\n  return {\n",
         "  Object.assign(STUECK, Z2.STUECK, Z3.STUECK, Z4.STUECK, Z5.STUECK);\n  const EW = ENTWSTUECKE(Object.assign(X2, { weg, zweig, haltFrei }));\n  for (const [k, f] of Object.entries(EW.STUECK)) STUECK[k] = f(STUECK[k]);\n  return {\n    EW,\n"),
    ],
    # an inward corner of the border may cut into the free place before a door while its four corners are all inside
    'gbau/gb_regeln.js': [
        ("        if (site && site.boundary && dz.some(p => !inP(p, site.boundary)))\n", "        if (site && site.boundary && !ganzIn(dz, site.boundary))\n"),
        ("          else if (f.feuer && d < 5)\n", "          else if (f.feuer && d < 5 && !/^teich/.test(b.key))\n"),
        # (sparks over a pond of today harm nobody: it is among the buildings so that nothing is built on it)
        ("            ...((site && site.buildings) || []).map(b => ({ name: b.name, d: polyDist(foot, b.foot) })),\n",
         "            ...((site && site.buildings) || []).filter(b => !/^teich/.test(b.key)).map(b => ({ name: b.name, d: polyDist(foot, b.foot) })),\n"),
    ],
    'gbau/gb_ideen_natur3.js': [
        ("    satz(W, 5, `Am Abend führen ${de(out.length, 0)} Lichter vom Tor an den Platz.`);\n", "    satz(W, 5, W.L.site.belag ? (out.length > 1 ? `Am Abend zeigen ${de(out.length, 0)} Lichter den Weg.` : 'Am Abend zeigt ein Licht den Weg.') : `Am Abend führen ${de(out.length, 0)} Lichter vom Tor an den Platz.`);\n"),
    ],
    # the shelf „Ideen“: every garden as a plan on one's own plot, drawn one after the other once the shelf is open
    'gg/gg_fertig.js': [
        ("        : `<img class=\"gg-ideen-skizze\" src=\"${DIR}${esc(g.id)}.svg\" alt=\"\" loading=\"lazy\" decoding=\"async\">`;\n",
         "        : (LEER = LEER && LEER.site === GGIDEEN.site0() ? LEER : { site: GGIDEEN.site0(), svg: GBIDEEN.skizze({ items: [], pflanzen: [] }, GGIDEEN.site0(), { b: 300, quer: true }) }).svg;\n"),
        ("  const bild = g => {\n", """  let LEER = null, // the plot without a garden: until its plan is drawn
    vorne = false;
  const frisch = g => (DA.get(g.id) || {}).site === GGIDEEN.site0();
  // are all gardens drawn for the plot of now? if not they are drawn, one after the other in the worker, each card as soon as its plan is there
  function vor() {
    if (LISTE.every(g => frisch(g) || KLAPPT_NICHT.has(g.id))) return true;
    if (!vorne) {
      vorne = true;
      (async () => {
        for (const g of LISTE) {
          if (frisch(g) || KLAPPT_NICHT.has(g.id)) continue;
          try {
            if (!(await idee(g.id, { nebenbei: true }))) KLAPPT_NICHT.add(g.id);
          } catch (e) {
            console.warn('GGFERTIG: Vorschau', g.id, e);
            KLAPPT_NICHT.add(g.id);
          }
          neu();
        }
      })().finally(() => {
        vorne = false;
        neu();
      });
    }
    return false;
  }
  const KLAPPT_NICHT = new Set();
  const bild = g => {
"""),
        # (the shelf is the first thing one sees: its plans come a few seconds after the garden, beside the page)
        ("  const karten = () =>\n    LISTE.map(g => ({\n", "  let bald = 0;\n  const karten = () =>\n    (bald || (bald = setTimeout(vor, 4000))) &&\n    LISTE.map(g => ({\n"),
        ("    kopf,\n    klick,\n    get stand() {\n", "    kopf,\n    klick,\n    vor,\n    get stand() {\n"),
    ],
    'gg/gg_ideen.js': [
        ("    } else if (!R.stile && !R.stileLaeuft) stileZeichnen();\n    else if (R.stile && !R.stileLaeuft && !R.kur && !R.kurLaeuft) kuratiere();\n",
         "    } else if (window.GGFERTIG && !window.GGFERTIG.vor()) {\n    } else if (!R.stile && !R.stileLaeuft) stileZeichnen();\n"),
    ],
    # the page's adviser: a pond is no brook
    'gplan/gplan.js': [
        ("      brook: S0.wasser,\n", "      brook: ENTWLAGE.bach(window.GRUNDSTUECK),\n"),
        ("import { GBLAGE } from '../gbau/gb_lage.js';\n", "import { GBLAGE } from '../gbau/gb_lage.js';\nimport { ENTWLAGE } from '../grund/entwuerfe/entw_lage.js';\n"),
    ],
    # a finer raster for a gap beside a house
    'gbau/gb_natuerlich.js': [
        ("    const S = 0.5,\n      G = E.G,\n      nx = Math.ceil(((G.nx - 1) * Q) / S),", "    const S = o.schritt || 0.5,\n      G = E.G,\n      nx = Math.ceil(((G.nx - 1) * Q) / S),"),
    ],
}
