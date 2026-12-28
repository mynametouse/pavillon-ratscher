"""The places of package A (karte) in the seam (how it works: naht.py, bauen3d.py): the aerial photo of the property under the plan, its houses as things of today."""
# „Vergleichen: Luftbild“ stays, with the photo of this property from its state's service, once it is asked for (grund/welt/luftbild.js)
BLEIBT = [r'gg/gg_luftbild\.js']
DAZU = {'grund/welt/luftbild.js': 'grund/welt/haeuser.js', 'grund/welt/luftboden.js': 'grund/welt/luftbild.js', 'grund/welt/nahfoto_glsl.js': 'core/detail.js',
    'grund/welt/regen.js': 'grund/formen/formen_plan.js', 'grund/welt/schutz.js': 'grund/welt/regen.js'}  # (after the ground, the adviser and the frame's list of tools)
TEXT = {
    # the real land round the property: where the photo counts says its fourth channel (grund/welt/luftboden.js), not the zone and the track of the other garden
    'garden/env.js': [('          float gKeep = max( 1.0 - smoothstep( 0.0, 18.0, gdz )', '          if ( uGeoMap > 0.5 ) gKeep = gMsk.g;', '''          vec2 gou = vec2( uGeoAB.x * gW.x - uGeoAB.y * gW.y + uGeoBox.x, uGeoAB.y * gW.x + uGeoAB.x * gW.y + uGeoBox.y ) * uGeoBox.z;
          vec2 goIn = step( vec2( 0.0 ), gou ) * step( gou, vec2( 1.0 ) );   // (beyond the picture its edge would be drawn on and on)
          float gKeep = 1.0 - texture2D( uGeoTex, gou ).a * goIn.x * goIn.y;
'''),
        # … and at one's feet its edges, blades and grit instead of a smear (grund/welt/nahfoto_glsl.js)
        ("import { BODENGLSL } from './boden_glsl.js'; // natur-boden\n", "import { BODENGLSL } from './boden_glsl.js'; // natur-boden\nimport { NAHFOTO } from '../grund/welt/nahfoto_glsl.js';\n"),
        ('      BODENGLSL.LAUB +\n', '      BODENGLSL.LAUB +\n      NAHFOTO(DETAIL.L.asphalt, DETAIL.tile.asphalt) +\n'),
        ('          dt = mix( vec3( dl ), dt, 0.55 );\n', '''          dt = mix( vec3( dl ), dt, 0.55 );
          gNahGras = dt; gNahKies = grav / max( textureLod( tDet, vec3( 0.5, 0.5, ${LY('gravel')} ), 12.0 ).rgb, vec3( 0.015 ) );
'''),
        ('if ( uGeoFlat < 0.5 && uGeoMap < 0.5 ) gO = landDetail( gW, gO, length( vViewPosition ) );', 'if ( uGeoFlat < 0.5 && uGeoMap < 0.5 ) gO = nahFoto( gW, gou, landDetail( gW, gO, length( vViewPosition ) ), 1.0 - gKeep, bTon, bN, gMsk.r, vViewPosition );'),
        ('mix( nL, nG, gMsk.r ), gMsk.g )', 'mix( nL, nG, max( gMsk.r, gNahK * gNah ) ), max( gMsk.g, gNah ) )'),
    ],
    # the blades follow the photo wherever it counts (its fourth channel), not only beyond the box of the finer map: none on grey and brown ground, as in the ground under them
    'bewuchs/bw_halm.js': [
        ('  if ( uBwF.w > 0.5 && site < 0.5 && crop < 0.5 ) {\n', '  if ( uBwF.w > 0.5 && crop < 0.5 ) {\n'),
        ('      vec3 pc = texture( tBwF, uv ).rgb;\n', '      col = mix( col, pc *', '''      vec4 pf = texture( tBwF, uv ); vec3 pc = pf.rgb;
      float lp = max( dot( pc, vec3( 0.3, 0.59, 0.11 ) ), 0.004 ), gr = smoothstep( -0.01, 0.055, ( pc.g - max( pc.r, pc.b ) ) / lp + 0.16 * ( 1.0 - smoothstep( 0.03, 0.12, lp ) ) );
      dens *= mix( 1.0, gr, pf.a );
'''),
        ('max( lp, 0.01 ) ), 0.3 );', 'max( lp, 0.01 ) ), 0.45 * pf.a );'),
    ],
    # how far one can step back: until the whole property and the street round it are seen, however large it is (the other garden: 70 m from above, a plan of 170 m)
    'gg/gg_luftbild.js': [
        ("import { GGORD } from './gg_ordnung.js';\n", "import { GGORD } from './gg_ordnung.js';\nimport { LUFTWELT } from '../grund/welt/luftbild.js';\n"),
        ('  const X0 = -64,\n    X1 = 64,\n    Y0 = -60,\n    Y1 = 68;\n', '  const { x0: X0, x1: X1, y0: Y0, y1: Y1 } = LUFTWELT.kasten;\n'),
        ("    el.onload = () => {\n      U.da = true;\n      neuZeichnen();\n    };\n    el.src = BASE + 'luftbild/garten.jpg';\n", ''),
        ('    else stage.appendChild(el);\n    U.bild = el;\n    return el;\n  }\n', '''    else stage.appendChild(el);
    U.bild = el;
    holeFoto();
    return el;
  }
  function holeFoto() {
    LUFTWELT.lade(U.bild, da => {
      U.da = da;
      if (!da && U.bild) U.bild.style.display = 'none';
      panel();
      neuZeichnen();
      const G = rahmen();
      if (da && G && G.neu) G.neu();
    });
  }
'''),
        # what of the packet lies in the picture: ways, water, the houses next door, its own where they stand now
        ('  function linien() {\n', '  const punkte = (L, pr) =>', '  const linien = () => LUFTWELT.linien;\n'),
        ("    for (const l of Z.bach) zug(l, 'gg-luft-bach');\n", "    for (const l of Z.bach) zug(l, 'gg-luft-bach');\n    for (const H of Z.nb) poly(H, 'gg-luft-nb');\n"),
        ("    poly(rectCorners(LAGE.kasten([0, 4, 0, 4])), 'gg-luft-haus');\n", "    for (const H of LUFTWELT.haeuser()) poly(H, 'gg-luft-haus');\n"),
        ("      if (!d.weg && !d.fest) poly(", "      if (!d.weg && !d.fest && d.art !== 'haus') poly("),
        ('  function garagenWort(gp) {\n', '  const ECKEN = {', '  function garagenWort() {}\n'),
        ("        if (a === 'lage') lage();\n", "        if (a === 'nochmal') holeFoto();\n"),
        ('      key = [LAGE.an, U.was,', '      key = [LUFTWELT.nr, U.was,'),
        ("'Die Grenze, wie sie nach Luftbild und Zeichnung vorgegeben ist'", "'Die Grenze, wie du sie auf der Karte festgelegt hast'"),
        ('<label class="gg-luft-regler" title=', '<div class="gg-luft-was"', '${LUFTWELT.regler(U.mix)}` +\n      `'),
        ('      (LAGE.an\n        ? `', "      '</div>' +\n", '      LUFTWELT.quellzeile() +\n'),
        # (one's own houses on the shelf „Heute“: on the photo, without one on the small drawn plan, with their real outline)
        ('/svg>`;\n  }\n  // v27b (Falko', '/svg>`\n      .replace(/<polygon.*?\\/>/s, LUFTWELT.umriss(id) || (m => m));\n  }\n  // v27b (Falko'),
        # the whole border on the shelf's cards, of a long and narrow property, too
        ('      w0 = zaun ? 30 : Math.min(X1 - X0,', "      f = v => v.toFixed(2),\n      art = zaun", '''      breit = k => 1.25 * (Math.max(...P.map(p => p[k])) - Math.min(...P.map(p => p[k]))),
      w0 = zaun ? 30 : Math.max(breit(0), breit(1) / 0.62),
      h = w0 * 0.62,
      drin = (m, a, b, s) => (s > b - a ? (a + b) / 2 : Math.min(Math.max(m, a + s / 2), b - s / 2)),
      x = drin(mitte(0), X0, X1, w0),
      y = drin(mitte(1), Y0, Y1, h),
'''),
        ('<image href="${BASE}luftbild/garten.jpg" width="${X1 - X0}" height="${Y1 - Y0}" preserveAspectRatio="none"/><polygon', '${LUFTWELT.grund()}<polygon'),
        ('<image href="${BASE}luftbild/garten.jpg" width="${X1 - X0}" height="${Y1 - Y0}" preserveAspectRatio="none"/>${L.map(', '${LUFTWELT.grund()}${L.map('),
        # (light lines are for the photo; on the drawn plan they are dark)
        ("stroke=\"${zaun ? '#fff' : '#ffe9a0'}\" stroke-width=\"2\"", "stroke=\"${!LUFTWELT.url ? (zaun ? '#8a5a2b' : '#23241f') : zaun ? '#fff' : '#ffe9a0'}\" stroke-width=\"${LUFTWELT.url ? 2 : 1.4}\""),
        # (a house with something round it)
        ('      w = Math.max(18, 2.5 * Math.max(r.hx, r.hy) + 7),', '      w = Math.max(22, 3.4 * Math.max(r.hx, r.hy) + 8),'),
    ],
    # (a property may be longer than the other garden)
    'garden/site_lage.js': [('      P.length <= 200 &&\n', '      P.length <= 2000 &&\n'), ('Math.abs(v) < 150)', 'Math.abs(v) < 1500)')],
    # the houses of the packet are things of today (grund/welt/haeuser.js): chosen like one, one card each on the shelf „Heute“, those next door none
    # and the frame shows this property when it shows all of it (there stood the box of the other garden; the plan and the bird's eye: naht_pruefer.py)
    'gg/gg_rahmen.js': [
        ('  function planRahmen() {\n', '''  const grund = () => {
    const g = (window.GBLAGE && window.GBLAGE.garten) || window.GRUNDSTUECK.grenze;
    return [0, 1].map(k => g.map(p => p[k])).map(L => [Math.min(...L), Math.max(...L)]);
  };
  function planRahmen() {
'''),
        ('  const GANZ = [...LAGE.nach(2, -4), 1, 68, 38, LAGE.az(250)];\n', '''  const GANZ = (([a, b], [c, d]) => {
    const x = (a + b) / 2,
      y = (c + d) / 2;
    return [x, y, (KERN.ground(x, y) || 0) + 1, Math.max(68, 1.55 * Math.max(b - a, d - c)), 38, 250];
  })(...grund());
'''),
       ("      if (b) waehle(b.key === 'pavillon' ? 'pavillon' : 'bestand', b.key);", "      if (b) waehle(window.HEUTE.has(b.key) ? 'heute' : 'bestand', b.key);")],
    'gg/gg_bibliothek.js': [
        ('        if (seen.has(b.key)) continue;\n', '        if (seen.has(b.key) || b.nachbar || window.HEUTE.has(b.key)) continue;\n'),
        ("gruppe: nb ? 'Nachbarn' : 'Kleines von heute',", "gruppe: nb ? 'Nachbarn' : d.art === 'haus' ? 'Gebäude' : 'Kleines von heute',"),
        # (small plans of this garden instead of the photo of the other one)
        ('<img src="${esc(BASE)}luftbild/garten.jpg" alt="" loading="lazy" decoding="async">', '''${window.GGLUFT.linienBild('grenze')}'''),
        ("          bild: BASE + 'luftbild/garten.jpg',\n          zeile: 'auf dem Luftbild',", "          bild: window.GGLUFT.linienBild('baum'),\n          zeile: 'auf dem Luftbild',"),
        ("window.GGLUFT.linienBild(was) || BASE + 'luftbild/garten.jpg'", "window.GGLUFT.linienBild(was) || window.GGLUFT.linienBild('grenze')"),
    ],
}
