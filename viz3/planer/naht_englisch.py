"""The second language in the page of the 3D garden (docs/planer/englisch.md): the program itself stays as it is, src/grund/sprache/sprache.js translates what it shows.
Here only what the layer over the page cannot do by itself: a place for the switch, and that the search knows the English names too."""

# (EN(t): the English of a text while the page is English, otherwise nothing)
_EN = "const EN = t => (window.SPRACHE && window.SPRACHE.an && t ? window.SPRACHE.leise(t) : '');"
TEXT = {
    'gg/gg_ordnung.js': [
        ("""    const k = [e.name, e.zeile, e.text, e.gruppe, e.such].join('|');
""", """    """ + _EN + """
    const k = [e.name, e.zeile, e.text, e.gruppe, e.such, EN(e.name)].join('|');
"""),
        ("""      const n = norm(e.name),
        s = norm([e.such, e.gruppe].join(' ')),
        t = norm([e.zeile, e.text].join(' '));
""", """      const n = norm(EN(e.name) + ' ' + e.name).trim(),
        s = norm([e.such, e.gruppe, EN(e.gruppe)].join(' ')),
        t = norm([e.zeile, e.text, EN(e.zeile), EN(e.text)].join(' '));
"""),
        ("""        for (const w of String(e.name).split(/[^A-Za-zÄÖÜäöüß0-9]+/))
""", """        for (const w of String(window.SPRACHE && window.SPRACHE.an ? window.SPRACHE.leise(e.name) : e.name).split(/[^A-Za-zÄÖÜäöüß0-9]+/))
"""),
        # (two tabs whose one word means something else elsewhere: „Platz“ is a patio on the shelf, „Aufbau“ how a house is built)
        ("""      name: 'Platz',
      satz: 'Zeigt für das gewählte Ding, wo es passt',
""", """      name: 'Wo es passt',
      satz: 'Zeigt für das gewählte Ding, wo es passt',
"""),
        ("""      name: 'Aufbau',
      satz: 'Die Stockwerke""", """      name: 'Stockwerke',
      satz: 'Die Stockwerke"""),
    ],
    # (one German word, two things: the German sentence is the key of its English one, so it says here which of the two it means – a bulb and a pear, a basket and the head of a sunflower)
    'gg/gg_familie.js': [(alt + ende, neu + ende) for alt, neu, ende in (
        ('lichterkette-frei:birnen=Birnen', 'lichterkette-frei:birnen=Glühbirnen', '|'),
        ('korblampe=Korb', 'korblampe=Geflochten', '|'),
        ('feuerkorb=Korb', 'feuerkorb=Feuerkorb', '|'),
        ('kerzenkranz=Kranz', 'kerzenkranz=Kerzenkranz', '|'),
        ("['kranz', 'Kranz', 'dinge/deko'", "['kranz', 'Türkranz', 'dinge/deko'", ','),
        ('baumscheibe=Baumscheibe', 'baumscheibe=Scheibe vom Stamm', '|'),
        ('tontopf=Einer', 'tontopf=Ein Topf', '|'),
        ('sandkasten=Kasten', 'sandkasten=Sandkasten', '|'),
        ('werkzeugkasten=Kasten|werkzeugkiste=Kiste|werkzeugwand=Wand|schraubenglaeser=Schrauben', 'werkzeugkasten=Werkzeugkasten|werkzeugkiste=Werkzeugkiste|werkzeugwand=Werkzeugwand|schraubenglaeser=Schraubengläser', "'"),
        ('vs-modul=Fest', 'vs-modul=Fest montiert', '|'),
    )],
    # (a hollow in the ground and the tray of a barrow, a ditch and to dig one, steps in a slope and the stages of a filter)
    'pflege/rob_werk.js': [("""        'Mulde',
        'Mulde',
""", """        'Karrenwanne',
        'Karrenwanne',
"""), ("teile: ['Mulde']", "teile: ['Karrenwanne']")],
    'pflege/rob_karre.js': [("K.teil('Mulde');", "K.teil('Karrenwanne');")],
    'gg/gg_mitbau.js': [("graben: 'Graben',", "graben: 'Ausheben',")],
    'vs/vs_wasser.js': [("""              name: 'Stufen',
""", """              name: 'Filterstufen',
""")],
    'gg/gg_bibliothek.js': [
        ("""        art = GGORD.norm(f.name).startsWith(w) || !genannt,
""", """        art = GGORD.norm(f.name).startsWith(w) || (window.SPRACHE && window.SPRACHE.an && GGORD.norm(window.SPRACHE.leise(f.name)).startsWith(w)) || !genannt,
"""),
    ],
}

SEITE = {
    'menu.html': [
        ('<a class="mresume" href="./">Meine Gärten</a>', '<a class="mresume" href="./">Meine Gärten</a>\n          <span data-sprache="mresume"></span>'),
    ],
}
