"""Whole gardens for any plot (docs/features/entwurf.md, docs/planer/entwuerfe.md): the design engine of viz3/src/entwurf/, its window, and what puts both into the shelf
„Gärten“ (viz3/src/grund/entwurf_ein.js on the page, viz3/src/grund/entwuerfe/entw_motor.js there and in the worker that draws gardens beside the page)."""
_M = 'raster schnitt worte lage form plan konzept pflanzung guete fragen ecken . bild dinge fenster'.split()
_P = ['gbau/gb_form.js'] + ['entwurf/entwurf.js' if m == '.' else f'entwurf/entwurf_{m}.js' for m in _M]
DAZU = {_P[i]: _P[i - 1] for i in range(1, len(_P))}
DAZU['grund/entwuerfe/entw_motor.js'] = 'gg/gg_ideen.js'
# (grund/entwurf_ein.js itself stands in viz3/src/modules.txt)
# (what it changed in the program is the program's own since V56, 28.12.2026: both pages have the engine on their shelf – gbau/gb_form.js, gbau/gb_ideen.js, gbau/gb_entwurf.js,
# lazy/entwurf.js, gg/gg_ideen.js)
TEXT = {}
