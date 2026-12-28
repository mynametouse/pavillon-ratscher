"""The pictures on the cards: taken in the planner's own invented gardens (tools/planer/bilder.py → viz3/planer/beispiele/bilder/), so that nobody sees the houses of the other
garden – on the ready gardens, the styles, the corners, the strings of lights and in the welcome. viz3/test/planer_worte.py looks for what is left, viz3/test/unit/planer_bilder.test.mjs
whether every card has its own.

The pictures of single things on open grass (gbau/bilder/ of the website) stay: 720 of them show nothing but the thing. FREMD are the others: what stands in that garden today, and its
brook with a house behind it. Their cards show the drawing of the catalogue, as every entry without a picture does; EIGEN has pictures of its own instead.
"""
import os
DIR = 'beispiele/bilder/'
EIGEN = ['lichterkette-frei-' + k for k in ('birnen', 'punkte', 'lampions', 'laternen', 'baum', 'wimpel', 'laub')] + ['vs-modul', 'vs-zentrale']
FREMD = r'^(bestand-|heute-(?!jung-|pflanzloecher$)|bau-ufer-|vorlage-bach-)'
# The everyday things (gg/gg_alltag_dinge.js) and the carport are newer than the website's pictures: bauen.sh lays theirs beside the planner's own. Once they
# stand on the website (viz3/extra/garten-bilder goes live with the other garden) NEU and the line in bauen.sh can go.
QUELLE = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'extra', 'garten-bilder', 'dist', 'gbau', 'bilder')
NEU = sorted(f[:-4] for f in os.listdir(QUELLE) if f.startswith('moebel-al-') or f == 'vorlage-carport.jpg')

TEXT = {
    'gg/gg_fertig.js': [
        ("const DIR = BASE + 'gaerten/';", f"const DIR = '{DIR}';"),
        ('src="${DIR}${esc(g.id)}-${z}.jpg"', 'src="${DIR}${esc(g.id)}-${z}.webp"'),
    ],
    'gg/gg_ideen.js': [('src="${BASE}gaerten/stil-${esc(G.id)}.jpg"', f'src="{DIR}stil-${{esc(G.id)}}.webp"')],
    'gg/gg_szenen_bild.js': [
        ("((typeof window !== 'undefined' && window.ASSET_BASE) || '') + `gbau/szenen/${id}-${wann}.jpg`", f'`{DIR}ecke-${{id}}-${{wann}}.webp`'),
        ("'insel-apfel insel-nuss", "'insel-bach insel-apfel insel-nuss"),
    ],
    # (the tile stands for all of them: the one with the fire and the light in the window)
    'gg/gg_neu.js': [('`${BASE}gaerten/${g.id}-abend.jpg`', f"'{DIR}abendgarten-abend.webp'")],
    'gbau/gb_bilder.js': [
        ('  const S = { st:', f"  const EIGEN = new Set({['bau-' + k for k in EIGEN]}),\n    NEU = new Set({NEU}),\n    FREMD = /{FREMD}/;\n  const S = {{ st:"),
        ('if (KEY_RE.test(k) &&', 'if (KEY_RE.test(k) && !FREMD.test(k) &&'),
        ("return S.idx[k] ? base() + DIR + k + '.jpg' : '';", f"return NEU.has(k) ? '{DIR}' + k + '.jpg' : !S.idx[k] ? '' : EIGEN.has(k) ? '{DIR}' + k.replace('bau-', 'ding-') + '.webp' : base() + DIR + k + '.jpg';"),
    ],
}
