"""Whole gardens for any plot (docs/features/entwurf.md, viz3/src/entwurf/): the engine, its window, and the module that opens it in the 3D garden.
A template: copy it to viz3/planer/naht_entwurf.py and entwurf_ein.js to viz3/src/grund/entwurf_ein.js (tried on planer/naechster 33bc77460, 28.12.2026)."""
_M = 'raster worte lage form plan konzept pflanzung guete fragen ecken . bild dinge fenster'.split()
_P = ['gbau/gb_form.js'] + ['entwurf/entwurf.js' if m == '.' else f'entwurf/entwurf_{m}.js' for m in _M]
DAZU = {_P[i]: _P[i - 1] for i in range(1, len(_P))}
DAZU['grund/entwurf_ein.js'] = 'gg/gg_ideen.js'
