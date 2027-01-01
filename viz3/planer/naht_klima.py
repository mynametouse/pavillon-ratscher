"""What package D (docs/planer/klima.md) adds to the seam of naht.py: the adviser speaks the law of the state the garden lies in (src/grund/klima/ortsrecht.js) –
hedges, buildings near the boundary, permits, trees. The other garden's sentences and numbers for Thuringia go; its keys and levels stay, the plan's colours and the ideas know them.
And the plants are seen from this place (standort.js, standort_regal.js): sixty more of them, what suits first, frost and soil of the garden instead of the valley's."""


RECHT = "import { ORTSRECHT } from '../grund/klima/ortsrecht.js';\n"
ORT = "import { STANDORT } from '../grund/klima/standort.js';\n"
REGAL = "import { STANDORTREGAL } from '../grund/klima/standort_regal.js';\n"


def dazu(erste, was=RECHT):
    # behind the first import of the file
    return (erste, erste + was)


TEXT = {
    'gbau/gb_regeln.js': [
        dazu("import { TIERE2 } from './gb_mehr_tierchen.js'; // natur-tierchen\n"),
        ("    aussen: 'Thüringer Bauordnung § 63 Abs. 1 Nr. 1 a; Baugesetzbuch § 35',\n    abstand: 'Thüringer Bauordnung § 6 Abs. 5 und 7',\n", ''),
        ('    let atBoundary = 0;\n', '    let atBoundary = 0,\n      langAn = 0;\n'),
        # (that wheels do not save a shepherd's hut the permit is true and good to know, and nothing against the plan: ready-made gardens arrived with an orange remark for it.
        # The other garden has a hut of its own in its plan and counts as it always did)
        ("rundhaus-lehm ufer-frei'", "rundhaus-lehm ufer-frei wagen-recht'"),
        ('            const privileg = f.geschlossen && !f.aufenthalt && !f.feuer && f.wandMittel <= 3.0;\n', ''),
        ("            } else if (!f.geschlossen)\n              add(\n                it.id,\n                'hint',\n                'grenze-offen',", '      // ---- the brook ----\n', """            } else {
              const r = ORTSRECHT.baurat({ name: nm, d, f, lang: Math.max(o.w, o.d), dach: o.dach !== 'pergola' });
              if (r) {
                atBoundary += r.anGrenze;
                langAn = Math.max(langAn, r.anGrenze);
                add(it.id, ...r.rat);
              }
            }
          }
        }
      }
"""),
        ('          // the neighbour law measures from the middle of the plants (§ 47); the distance grows with the height (§ 45)\n', "          if (ty === 'hecke')\n            add(", """          const mitte = site && site.boundary ? polyDist(corners(it, [-o.w / 2, o.w / 2, -0.01, 0.01]), site.boundary) : 99,
            r = ORTSRECHT.heckenrat({ name: nm, h: o.h, mitte, tiefe: o.d, P: foot });
          if (r) add(it.id, ...r);
"""),
        ('      const sum = closed.reduce((s, it) => s + it.B.facts.grund, 0);\n', '    if (\n      items.some(\n        it => it.B.facts.terrasse', """      const g = ORTSRECHT.genehmigung(closed.map(it => ({ typ: typeOf(it), name: it.B.facts.name, f: it.B.facts })));
      if (g) add(null, ...g);
    }
"""),
        ("      add(\n        null,\n        'gut',\n        'pergola',\n", '    if (atBoundary > 9)\n', '      for (const r of [ORTSRECHT.pergola()].filter(Boolean)) add(null, ...r);\n'),
        ('    if (atBoundary > 9)\n', '    return out;\n  }\n  return { check, corners', '    const an = ORTSRECHT.grenzsumme(atBoundary, langAn);\n    if (an) add(null, ...an);\n'),
    ],
    'gbau/gb_linie.js': [
        dazu("import { GBFORM } from './gb_form.js';\n"),
        ('      const need = heckenAbstand(o.h),\n        dm = X.dist', '      const t = HTIPP[o.hecke];\n', """      const mitte = X.dist ? X.dist(GBFORM.welt({ x: it.x, y: it.y, az: it.az }, W.L)) : 99,
        name = (HECKEN[o.hecke] || HECKEN.schnitt).name,
        r = ORTSRECHT.heckenrat({ name, h: o.h, mitte, tiefe: o.f.b, eng: true, P: GBFORM.welt({ x: it.x, y: it.y, az: it.az }, W.L) });
      if (r) out.push(r);
"""),
    ],
    # the plan while a thing is moved: its colour, and the line it snaps to
    'gbau/gb_masse.js': [
        dazu("import { GBBAU } from './gb_bau.js';\n"),
        ('      const h = B.o.h,\n        need = h <= 1', "    }\n    if (g.d >= 3 - 1e-6) return f.klein ? '' : 'ok';\n", '      return ORTSRECHT.heckenstufe(B.o.h, g.mitte ?? g.d + B.o.d / 2, B.o.f ? B.o.f.b : B.o.d);\n'),
        ("    if (g.d >= 3 - 1e-6) return f.klein ? '' : 'ok';\n", '  }\n  // ---------------- snapping', """    if (!f.klein) return ORTSRECHT.baustufe(g.d, f);
    if (g.d >= 3 - 1e-6) return '';
    return (item.typ === 'kompost' && g.d < 1) || f.funken ? 'hint' : '';
"""),
        ('const soll = opt.grenze ?? 3,', 'const soll = opt.grenze ?? ORTSRECHT.bauabstand(),'),
    ],
    'gbau/gb_zonen.js': [("'unter 3 m zur Grenze'", "'zu nah an der Grenze'"), ("'mehr als 9 m Gebäude an der Grenze'", "'zu viel Gebäude an der Grenze'")],
    'gbau/gb_assistent.js': [
        dazu("import { GPSONNE } from '../gplan/gp_sonnenkarte.js';\n"),
        ("Und ein Aufenthaltsraum braucht 3 m Abstand zur Grenze.'", "Und ein Aufenthaltsraum braucht ' + String(ORTSRECHT.bauabstand()).replace('.', ',') + ' m Abstand zur Grenze.'"),
    ],
    # the ideas put a hedge where the adviser has nothing to say
    'gbau/gb_ideen.js': [
        dazu("import { GBKAT } from './gb_katalog.js';\n"),
        ('        need = h <= 1 ? 0.25', '        dm = polyDist(', ''),
        ('if (dm < 2 * need + 0.05) return false;', 'if (dm < ORTSRECHT.heckenplatz(h, B.o.d)) return false;'),
    ],
    'gbau/gb_ideen_natur.js': [
        dazu("import { GBFORM } from './gb_form.js';\n"),
        ('{ innen: 2, welle: 0.9,', '{ innen: Math.max(2, ORTSRECHT.heckenplatz(2.2, 1.5) + 0.1), welle: 0.9,'),
        ('recht: 1.92 }', 'recht: ORTSRECHT.heckenplatz(2.2, 1.5) }'),
        ('{ innen: 1.1, welle: 0.45,', '{ innen: Math.max(1.1, ORTSRECHT.heckenplatz(1.5, 0.7) + 0.1), welle: 0.45,'),
        ('recht: 1.02 }', 'recht: ORTSRECHT.heckenplatz(1.5, 0.7) }'),
    ],
    # the plants: their distances are the state's
    'gplan/gplan.js': [
        dazu("import { SAVE } from '../core/save.js';\n", RECHT + ORT + REGAL),
        ('      D.roh = { pflanzen, regeln, gilden };', '      D.roh = STANDORT.daten({ pflanzen, regeln, gilden });\n      if (regeln) D.roh = ORTSRECHT.daten(D.roh);'),
        # the card of a chosen plant: does it suit the place?
        ("      '<div class=\"gp-row\">' +\n      (pl || it.sch\n", "      STANDORTREGAL.karte(p, W) +\n      '<div class=\"gp-row\">' +\n      (pl || it.sch\n"),
        ('    changed,\n', '    changed,\n    recheck,\n'),
    ],
    'gg/gg_eigenschaften.js': [
        dazu("import { $ } from '../core/head.js';\n", REGAL),
        ('      if (!I.hinweise.length)\n', '      h += STANDORTREGAL.karte(GPLAN.data.db.byId.get(it.id), I.hinweise);\n      if (!I.hinweise.length)\n'),
    ],
    # the shelf of plants: climate and soil above it, what suits first, a sign on every card
    'gg/gg_bibliothek.js': [
        dazu("import { BASE } from '../core/head.js';\n", REGAL),
        ('    for (const layer of M.LAYERS)\n      for (const p of db.list) {\n        if (p.schicht !== layer) continue;\n        const F = M.finalSize(p),\n',
         '    for (const p of STANDORTREGAL.liste(M.LAYERS.flatMap(l => db.list.filter(q => q.schicht === l)))) {\n        const layer = p.schicht,\n          F = M.finalSize(p),\n'),
        ("          text: [p.art, p.text].filter(Boolean).join(' – '),\n", "          text: [p.art, p.text, STANDORTREGAL.satz(p)].filter(Boolean).join(' – '),\n          zeichen: STANDORTREGAL.zeichen(p),\n"),
        ("    kopf: () => (GPLAN.ready ? '' : '<p class=\"gg-leise\">Die Pflanzen", "    klick: t => STANDORTREGAL.klick(t),\n    kopf: () => (GPLAN.ready ? STANDORTREGAL.kopf(() => GG.neu(), GG.bibliothek.gruppe) : '<p class=\"gg-leise\">Die Pflanzen"),
        ("${e.steht ? '<i class=\"gg-da\">steht schon da</i>' : ''}", "${e.steht ? '<i class=\"gg-da\">steht schon da</i>' : e.zeichen || ''}"),
    ],
    'gplan/gplan_rules.js': [
        dazu("import { GPMODEL as M } from './gplan_model.js';\n", RECHT + ORT),
        ("              ' m bis zur Grenze – nach Thüringer Nachbarrecht mindestens ' +\n", "              ' m bis zur Grenze – ' +\n              ORTSRECHT.wo() +\n              ' mindestens ' +\n"),
        # frost and soil are the place's; what nobody knows is not spoken of
        ('    const frostWhy = fact(\n', '    const frostWhy = STANDORT.frostsatz() || fact(\n'),
        ('      if (bl && bl.monate && bl.monate[0] <= 4', '      if (bl && bl.monate && STANDORT.frostblueht(p) && bl.monate[0] <= 4'),
        ('      // soil (estimated): kind, pH, moisture\n', '    if (frueh.length) {\n', '    }\n    for (const r of STANDORT.rat([...byPlant.values()])) add(...r);\n'),
        ('        (okSoil && okPh ? ', '        (STANDORT.bodenwort(p) || (okSoil && okPh ? '),
        (") +\n        ' (mag ' +\n", ")) +\n        ' (mag ' +\n"),
    ],
    'gplan/gp_bluete.js': [('GROSS.has(p.nachbarrecht)', "GROSS.has(String(p.nachbarrecht).replace(/-cm\\d+$/, ''))")],
}
