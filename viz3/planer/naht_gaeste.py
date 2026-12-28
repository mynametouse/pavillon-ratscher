"""Guests and a garden party on any property (planer/gaeste, docs/planer/gaeste.md): the same names as in naht.py, added after them. The party itself is the base's (gbau/gb_gaeste_*.js,
gg/gg_gaeste*.js); here is only what this side adds: what the map knows of the place, and the guests' cars, fetched when the first party with cars begins."""
DAZU = {
    'grund/welt/gaeste.js': 'gg/gg_gaeste_welt.js',
    'grund/welt/autos.js': 'gg/gg_gaeste_szene.js',
}
# the cars (src/grund/lazy/autos.js) and the worker that builds them (src/lazy/verkehr-bau.js) …
LAZY = ['autos', 'verkehr-bau']
# … and what only those two are made of: not in the page's program, but there for them
NEBEN = ['verkehr/vk_werk.js', 'verkehr/vk_bau.js', 'verkehr/vk_typen.js', 'grenzland/gl_karosse.js', 'grenzland/gl_typen.js']
# what is grilled has another name in every region; on the other half of the globe winter is in July
TEXT = {
    'gbau/gb_gaeste_feste.js': [
        ("kurz: 'Rostbratwurst, Wikingerschach, Lagerfeuer'", "kurz: 'Bratwurst, Wikingerschach, Lagerfeuer'"),
        ("kurz: 'Dezember, ein Feuer, heiße Becher'", "kurz: 'Winter, ein Feuer, heiße Becher'"),
        ("'Thüringer Rostbratwürste (je 120 g)'", "'Bratwürste (je 120 g)'"),
        ("'Rostbrätel oder Steaks (je 200 g)'", "'Steaks (je 200 g)'"),
    ],
    'gbau/gb_gaeste_worte.js': [("'Wer will eine Rostbratwurst?'", "'Wer will eine Bratwurst?'")],
    'gg/gg_gaeste_spiel.js': [("'Eine Rostbratwurst nehmen'", "'Eine Bratwurst nehmen'")],
}
