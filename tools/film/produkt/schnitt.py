"""schnitt.py: the cut of the product film, second version (Falko, 2.1.2027, 1:16): the scenes in their order and how long each of them is. Picture (film.py) and sound (tonplan.py) both read it.
The music has a beat every 0.75 s, a bar every 3.0 s: every cut lies on a beat."""
SCHNITT = [('anfang', 7.5), ('a2', 3), ('a1', 3.75), ('adresse', 3.75), ('flug', 3.75), ('erkannt', 4.5), ('verwandlung', 6), ('wahl', 4.5), ('rosen', 2.25), ('meer', 2.25), ('kinder', 2.25), ('wasser', 2.25), ('schreber', 3),
    ('gehen', 3.75), ('biene', 1.5), ('baum', 3), ('weg', 2.25), ('feuer', 2.25), ('idee', 5.25), ('haengematte', 3), ('laube', 3), ('glas', 1.5), ('regen', 1.5), ('sonne', 1.5), ('tag', 3.75), ('jahre', 8.25), ('ernte', 1.5),
    ('kosten', 2.25), ('plan', 2.25), ('pflock', 3.75), ('freunde', 4.5), ('schluss', 8)]
AB, LANG, D = {}, dict(SCHNITT), 0.0
for _n, _s in SCHNITT: assert abs(_s / 0.75 - round(_s / 0.75)) < 1e-9 or _n == 'schluss', _n; AB[_n] = D; D += _s
