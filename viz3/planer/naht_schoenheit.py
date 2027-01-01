"""How it looks (planer/schoenheit): the same names as in naht.py (DAZU, TEXT, SEITE), added after them. What does not depend on a place is changed in viz3/src itself (docs/BASIS.md);
here is only what the planner has and the other garden has not. The looks of the small pages: stil.css, src/grund/ablage/gaerten_stil.js; the phone: schale/header.html."""
DAZU = {
    # the ways, yards and terraces of today, laid as what they are
    'grund/welt/belag.js': 'grund/welt/linien.js',
    # … and without what a plan has laid in their place
    'grund/welt/belag_weg.js': 'garden/boden_echt.js',
    # the border as a fine line on the ground, seen from above
    'grund/welt/grenzlinie.js': 'gg/gg_ansicht.js',
    # what falls out of the windows of today's houses in the evening, and a calmer light of dusk
    'grund/welt/abendlicht_rein.js': 'render/stimmung.js',
    'grund/welt/abendlicht.js': 'grund/welt/abendlicht_rein.js',
    # the garden on paper: what is paved today, contour lines, whose maps it rests on
    'grund/welt/papier_ort.js': 'gg/gg_papier.js',
}
TEXT = {
    # where a plan takes up a yard of today the ground is painted green again and grass grows there (grund/welt/belag_weg.js)
    'garden/env.js': [
        ('let gpaint = mkCanvasG(GPM);', 'export let gpaint = mkCanvasG(GPM);'),
        ('const gmTex = new THREE.CanvasTexture(gmask);', 'export const gmTex = new THREE.CanvasTexture(gmask);'),
    ],
    'garden/grass.js': [
        ('const GMASK = (() => {', 'export const GMASK = (() => {'),
    ],
    # the finish of the picture: its contrast bends at the dark end instead of being cut off there. By day everything below a brightness of 15 of 255 was plain black: a garden house of dark
    # timber lost its boards on the side away from the sun (1.1.2027). From the middle on upwards nothing changes
    'render/render.js': [
        (
            'x = (x - 0.5) * contrast * stA.y + 0.5 + lift;',
            'float kk = contrast * stA.y; vec3 ge = (x - 0.5) * kk + 0.5; x = mix(0.5 * pow(max(x, 0.0) * 2.0, vec3(kk)), ge, step(0.5, x)) + lift;',
        ),
    ],
    # the tile of the group „Am Bach“: a corner of its own as it was photographed in the invented garden (the drawing of the first card says little)
    'gg/gg_bibliothek.js': [
        ("      fremd = kachel && t && t.includes('/')", "      fremd = kachel && g.name === 'Am Bach' ? 'beispiele/bilder/ecke-bachbank-tag.webp' : kachel && t && t.includes('/')"),
    ],
}
SEITE = {
    # the typefaces come from the planner's own address (schrift/): no garden asks a font service, and all pages wear the same
    'head.html': [
        ('<link rel="preconnect" href="https://fonts.googleapis.com">\n', '<link rel="stylesheet" href="schrift/schrift.css">\n'),
        ('<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Zen+Kaku+Gothic+New:wght@500;700&family=IBM+Plex+Sans:wght@400;500&family=IBM+Plex+Mono:wght@400&display=swap">\n', ''),
    ],
}
