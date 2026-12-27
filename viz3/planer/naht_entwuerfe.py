"""Ready-made gardens that fit any property (docs/planer/entwuerfe.md): what the garden generator of viz3/src/gbau does otherwise on a plot the planner made
(viz3/src/grund/grund_ideen.js). The recipes themselves stay as they are; what is new stands in viz3/src/grund/entwuerfe/."""
TEXT = {
    'gbau/gb_ideen.js': [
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
        ("      W.wege.map(k => k.L),\n      p,\n", "      EW.quellen(W),\n      p,\n"),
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
}
