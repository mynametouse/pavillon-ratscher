"""The places of package J (fotos) in the seam (how it works: naht.py, bauen3d.py): one's own photos beside the plan. The diary (gg/gg_tagebuch*.js) does the work; grund/fotos/
completes it from outside, only what it says about the place in a photo has to be said differently here (docs/planer/fotos.md)."""
DAZU = {
    'grund/fotos/foto_buehne.js': 'gg/gg_tagebuch.js',
    'grund/fotos/fotos.js': 'grund/fotos/foto_buehne.js',
}
TEXT = {
    'gg/gg_tagebuch.js': [
        ('Nichts wird hochgeladen, Ortsdaten aus den Fotos werden weder gelesen noch gespeichert.', 'Nichts wird hochgeladen. Weiß ein Foto, wo es gemacht wurde, hilft das nur beim Ausrichten; gespeichert wird die Stelle im Garten, nicht die Ortsdaten.'),
    ],
}
