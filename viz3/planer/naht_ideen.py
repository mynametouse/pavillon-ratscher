"""The seam of „Ideen“ (docs/planer/ideen.md): pictures from Pinterest, Instagram or a photo become corners of the garden. Everything about it is in src/grund/ideen/; the program that
looks at pictures runs beside the page (src/grund/lazy/ideen.js) and is loaded with the first picture, not before; altglas.js draws the greenhouse of old windows, bauen.js
builds a thing after a plan. Since V69 the window itself is part of the shared program (src/modules.txt): Falko's garden has it, too."""
import os

LAZY = ['ideen', 'altglas', 'bauen']
# three's own cutting into triangles, the file by itself: by the name "three" all of three.js would come along into the small program
TEXT = {'grund/ideen/bau_form.js': [("'three/src/extras/Earcut.js'", "'" + os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'node_modules', 'three', 'src', 'extras', 'Earcut.js').replace(os.sep, '/') + "'")]}
