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
    ],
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
