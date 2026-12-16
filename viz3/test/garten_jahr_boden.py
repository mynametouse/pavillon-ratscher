# garten-jahr: the ground's season – a trial of the lines proposed to the lead, in the test page only.
# Lawn and meadow stayed summer green in winter: the ground is the aerial photo (world/roads.js landDetail) and the garden's painted
# ground (garden/env.js). Those shaders are not this branch's to change; docs/features/garten-jahr.md („Für den Lead“) proposes a
# uniform (ROADS.U.uJahr) and a few lines of GLSL. garden/boden_jahr.js (BODENJAHR) sets the uniform once it exists.
# This test puts the same lines into the running page (the shader text of world/roads.js at run time, the garden ground's line
# through its onBeforeCompile; the ground materials compiled again – in the test browser only, nothing of the product) to show that
# they compile within the limits of a real graphics card and what they do:
#   - before: BODENJAHR works out the day's value but has nothing to set
#   - with the lines, in summer the picture is the same (uJahr.a = 0)
#   - in winter the garden's lawn and the meadows beyond are olive instead of green; paths and roofs stay
#   bash tools/browser_lock.sh python3 viz3/test/run.py --port 9086 --serve garten_jahr_boden
import sys, os, time, json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import lib

port = sys.argv[1]
OUT = lib.out('garten_jahr_boden')
ck = lib.Checks('garten_jahr_boden')

HELP = """window.JB = {
  // the mean colour (sRGB 0…255) of a part of the picture: shares of its width and height
  feld(x0, y0, x1, y1) { GAME.shot(); const c = document.querySelector('#stage canvas'), k = document.createElement('canvas'); k.width = k.height = 48; const q = k.getContext('2d', { willReadFrequently: true });
    q.drawImage(c, x0 * c.width, y0 * c.height, (x1 - x0) * c.width, (y1 - y0) * c.height, 0, 0, 48, 48); const p = q.getImageData(0, 0, 48, 48).data; let r = 0, g = 0, b = 0;
    for (let i = 0; i < p.length; i += 4) { r += p[i]; g += p[i + 1]; b += p[i + 2]; } const n = p.length / 4; return [Math.round(r / n), Math.round(g / n), Math.round(b / n)]; },
  // the lines of the proposal, put into the running page
  probe() { const P = { glsl: [false, false, false], boden: 0, garten: 0, zeile: 0 };
    const FN = 'vec3 jahrGras( vec2 p, vec3 c ) { if ( uJahr.a < 0.003 ) return c; float g = clamp( ( c.g - max( c.r, c.b ) ) * 14.0, 0.0, 1.0 ), w = uJahr.a > 0.99 ? 1.0 : smoothstep( 0.0, 0.5, uJahr.a * 1.5 - rdN( p * 0.21 ) ); return mix( c, dot( c, vec3( 0.3, 0.59, 0.11 ) ) * uJahr.rgb, 0.8 * w * g ); }';
    const g0 = ROADS.GLSL, g1 = g0.replace('uniform vec4 bRoad, uRoad, uDTile;', 'uniform vec4 bRoad, uRoad, uDTile, uJahr;'),
      g2 = g1.replace('vec3 bwFar( vec2 p, vec3 c, float dist );', FN + ' vec3 bwFar( vec2 p, vec3 c, float dist );'),
      g3 = g2.replace('return bwFar( p, c * ( 1.0 + n ), dist ); }', 'return bwFar( p, jahrGras( p, c * ( 1.0 + n ) ), dist ); }');
    P.glsl = [g1 !== g0, g2 !== g1, g3 !== g2]; if (!P.glsl.every(Boolean)) return P;
    ROADS.GLSL = g3; ROADS.U.uJahr = { value: new THREE.Vector4(1, 1, 1, 0) };
    const seen = new Set();
    GAME.scene.traverse(o => { for (const m of [].concat(o.material || [])) { if (!m || seen.has(m) || !m.onBeforeCompile) continue; seen.add(m);
      let key = ''; try { key = m.customProgramCacheKey ? String(m.customProgramCacheKey()) : ''; } catch (e) {}
      const garten = !!(m.userData && m.userData.leak && m.map && m.map.isCanvasTexture), land = /^geoterrain|^welt-tile/.test(key); if (!garten && !land) continue;
      const ob = m.onBeforeCompile, ck = m.customProgramCacheKey;
      m.onBeforeCompile = function (sh, r) { ob.call(this, sh, r); if (!garten) return; const f0 = sh.fragmentShader;
        sh.fragmentShader = f0.replace('gCol *= mix( vec3( 1.0 ), gTint, ( 1.0 - gMsk.g ) * 0.7 );', q => q + ' gCol = jahrGras( gW, gCol );'); if (sh.fragmentShader !== f0) P.zeile++; };
      m.customProgramCacheKey = function () { return (ck ? ck.call(this) : '') + '|jahrprobe'; };
      m.needsUpdate = true; garten ? P.garten++ : P.boden++; } });
    JB.P = P; return P; },
}"""

with lib.browser() as b:
    errs = []
    pg = lib.page(b, 1280, 760, errs, tier='mittel')
    lib.boot(pg, port, '?gg')
    E = pg.evaluate
    J = lambda js: json.loads(pg.evaluate('JSON.stringify(' + js + ')'))

    def steps(n=4, dt=0.05):
        for _ in range(n):
            E(f"GAME.step({dt})")

    def zeit(k):
        E(f"GGSONNE.jahreszeit('{k}')")
        E("GGSONNE.tageszeit('mittag')")
        steps(8)
        lib.settle_light(pg)
        steps(4)

    def vogel():
        E("GAME.orbit(215, 24, 85, [3, 4, 0])")
        steps(3)

    def dach():
        E("GAME.view(2.6, 2.0, 7.65, 0, -4, 62)")
        steps(3)

    def garten():
        E("GAME.view(3.6, 15.2, 1.7, -177, 2, 62)")
        steps(3)

    # parts of the Vogelblick: the garden's lawn south-west of the pavilion, the meadow beyond the track (top right)
    RASEN = (0.30, 0.78, 0.46, 0.92)
    WIESE = (0.80, 0.30, 0.95, 0.40)
    gr = lambda c: c[1] / max(1, c[0])

    try:
        E("localStorage.removeItem('pav-gbau-v1'); localStorage.removeItem('pav-site')")
        E(HELP)
        E("KERN.scenario('gartenbau').run()")
        steps(10)
        time.sleep(1.0)
        steps(4)
        E("window.GG && GG.falt && GG.falt.alles && GG.falt.alles(true)")
        E("GAME.setView3(false, true)")
        zeit('sommer')
        B0 = J("BODENJAHR.jetzt()")
        ck('without the lines in the ground shaders BODENJAHR has nothing to set – in summer its value is 0 anyway', B0['wirkt'] is False and B0['k'] == 0, json.dumps(B0))
        vogel()
        S0 = [J("JB.feld(%s, %s, %s, %s)" % RASEN), J("JB.feld(%s, %s, %s, %s)" % WIESE)]
        lib.shot(pg, OUT, 'a_sommer_vorher_vogel')
        zeit('winter')
        vogel()
        W0 = [J("JB.feld(%s, %s, %s, %s)" % RASEN), J("JB.feld(%s, %s, %s, %s)" % WIESE)]
        lib.shot(pg, OUT, 'b_winter_vorher_vogel')
        print('note vorher', json.dumps([S0, W0, J("BODENJAHR.jetzt()")]), flush=True)
        ck('today: in winter the garden’s lawn has the hue of summer (green over red as much as in June)', abs(gr(W0[0]) - gr(S0[0])) < 0.06 and gr(W0[0]) > 1.0, json.dumps([S0, W0]))
        # ---- the proposed lines, in the running page
        P = J("JB.probe()")
        steps(2)
        zeit('sommer')
        vogel()
        S1 = [J("JB.feld(%s, %s, %s, %s)" % RASEN), J("JB.feld(%s, %s, %s, %s)" % WIESE)]
        P = J("JB.P")
        ok, gl = lib.check_gl(pg, 16)
        ck('the lines go into the ground shaders (the uniform, the function, its call in landDetail; the garden ground’s line) and every program compiles within 16 textures',
           all(P['glsl']) and P['garten'] >= 1 and P['boden'] >= 1 and P['zeile'] >= 1 and ok, json.dumps([P, {k: gl[k] for k in ('programs', 'maxFrag', 'maxVert', 'bad', 'broken')}]))
        B1 = J("BODENJAHR.jetzt()")
        ck('with them, summer is as it was: BODENJAHR sets 0, lawn and meadow keep their colours', B1['wirkt'] and B1['k'] == 0 and all(abs(S1[i][j] - S0[i][j]) <= 3 for i in range(2) for j in range(3)), json.dumps([B1, S0, S1]))
        lib.shot(pg, OUT, 'c_sommer_nachher_vogel')
        zeit('winter')
        B2 = J("BODENJAHR.jetzt()")
        vogel()
        W1 = [J("JB.feld(%s, %s, %s, %s)" % RASEN), J("JB.feld(%s, %s, %s, %s)" % WIESE)]
        lib.shot(pg, OUT, 'd_winter_nachher_vogel')
        print('note nachher', json.dumps([B2, S1, W1]), flush=True)
        ck('in winter BODENJAHR sets the full value and an olive-brown (red a little over green)', B2['wirkt'] and B2['k'] == 1 and B2['ton'] and B2['ton'][0] > B2['ton'][1] > B2['ton'][2], json.dumps(B2))
        ck('… and the garden’s lawn has left its summer green: its hue moved clearly from green towards red-brown, its brightness stays',
           gr(W1[0]) < gr(W0[0]) - 0.05 and (W1[0][0] - W1[0][1]) > (W0[0][0] - W0[0][1]) + 4 and abs(sum(W1[0]) - sum(W0[0])) < 0.2 * sum(W0[0]), json.dumps([W0, W1]))
        dach()
        lib.shot(pg, OUT, 'd_winter_nachher_dach_n')
        garten()
        lib.shot(pg, OUT, 'd_winter_nachher_garten')
        for k in ['herbst', 'fruehling']:
            zeit(k)
            print('note', k, json.dumps(J("BODENJAHR.jetzt()")), flush=True)
            vogel()
            lib.shot(pg, OUT, f'e_{k}_nachher_vogel')
            dach()
            lib.shot(pg, OUT, f'e_{k}_nachher_dach_n')
        shader = [e for e in errs if 'Shader Error' in e or 'WebGLProgram' in e]
        ck('no shader error in the console', not shader, ' | '.join(e[:300] for e in shader[:2]))
    except Exception as ex:
        ck('the test ran to its end', False, repr(ex)[:300])
    ck.errors(errs, ignore=('Texture marked for update', 'Failed to load resource'))
sys.exit(ck.done())
