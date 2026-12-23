# natur-boden: the garden's ground – worn ways, tufts at the walls, clover, fallen leaves (docs/features/natur-boden.md).
#   - the map is worked out by itself, once the garden stands; the ways reach the doors and never leave the garden through the fence
#   - what is worn has short thin grass, what the mower does not reach long grass: the same map for the ground and the blades
#   - it follows the plan: a building moved leaves its worn doorstep behind and gets a new one
#   - fallen leaves lie in October, not in June; the ground at a place looks trodden there (pictures are measured)
#   - every shader program within 16 textures, no page errors
#   bash tools/browser_lock.sh python3 viz3/test/run.py --port 9215 --serve natur_boden
import sys, os, time, json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import lib

port = sys.argv[1]
OUT = lib.out('natur_boden')
ck = lib.Checks('natur_boden')
FELD = """(x0, y0, x1, y1) => { GAME.shot(); const c = document.querySelector('#stage canvas'), k = document.createElement('canvas'); k.width = k.height = 48; const q = k.getContext('2d', { willReadFrequently: true });
    q.drawImage(c, x0 * c.width, y0 * c.height, (x1 - x0) * c.width, (y1 - y0) * c.height, 0, 0, 48, 48); const p = q.getImageData(0, 0, 48, 48).data; let r = 0, g = 0, b = 0;
    for (let i = 0; i < p.length; i += 4) { r += p[i]; g += p[i + 1]; b += p[i + 2]; } const n = p.length / 4; return [Math.round(r / n), Math.round(g / n), Math.round(b / n)]; }"""

with lib.browser() as b:
    errs = []
    pg = lib.page(b, 1280, 760, errs, tier='mittel')
    lib.boot(pg, port, '?gg&lage=echt&modus=garten&bauphase=0&wetter=klar')
    E = pg.evaluate
    J = lambda js: json.loads(pg.evaluate('JSON.stringify(' + js + ')'))

    def steps(n=4, dt=0.05):
        for _ in range(n):
            E(f"GAME.step({dt})")

    def fertig():
        lib.until(pg, "!BODENECHT.jetzt().offen", 60)

    def zeit(k, h=13):
        E(f"GGSONNE.jahreszeit('{k}')")
        E(f"CLOCK.t = Math.floor(CLOCK.t / 1440) * 1440 + {h * 60}; DN.update(true)")
        steps(6)
        lib.settle_light(pg)

    # coordinates of the garden's drawing
    def fuss(x, y, yaw, pitch=-8, fov=60):
        X, Y = J(f"LAGE.nach({x}, {y})")
        E(f"GGANSICHT.geh('fuss', {{ sofort: true, x: {X}, y: {Y} }})")
        steps(3)
        E("GAME.setView3 && GAME.setView3(false)")
        for _ in range(2):
            E(f"GAME.view({X}, {Y}, KERN.ground({X}, {Y}) + 1.6, LAGE.az({yaw}), {pitch}, {fov}); 0")
            steps(4)
        E(f"GAME.view({X}, {Y}, KERN.ground({X}, {Y}) + 1.6, LAGE.az({yaw}), {pitch}, {fov}); 0")

    # the strongest wear within r of a place of the world
    WEAR = "((x, y, r) => { let m = 0; for (let i = -r; i <= r; i += 0.2) for (let j = -r; j <= r; j += 0.2) m = Math.max(m, (BODENECHT.an(x + i, y + j) || [0, 0])[1]); return m; })"
    try:
        E("localStorage.removeItem('pav-gbau-v1'); localStorage.removeItem('pav-site')")
        steps(10)
        time.sleep(1)
        steps(10)
        fertig()
        Z = J("BODENECHT.jetzt()")
        ck('the map of the ground was worked out by itself, with ways and buildings', Z['an'] and Z['n'] >= 1 and Z['gaenge'] >= 5 and Z['haeuser'] >= 6, json.dumps(Z))
        n0 = Z['n']
        steps(30)
        ck('… and nothing runs on while nothing changes', J("BODENECHT.jetzt().n") == n0)
        tor = J("STREAM.bridgeGardenEnd")
        garage = J("LAGE.nach(2, 4.9)")
        ck('worn at the gate and before the garage', E(f"{WEAR}({tor[0]}, {tor[1]}, 1.5)") > 0.3 and E(f"{WEAR}({garage[0]}, {garage[1]}, 0.5)") > 0.7)
        aus = E("""(() => { let n = 0; for (let x = -45; x < 45; x += 0.5) for (let y = -45; y < 45; y += 0.5) { const v = BODENECHT.an(x, y); if (!v || v[1] < 0.25) continue;
            if (!RASENECHT_IN(x, y) && Math.hypot(x - STREAM.bridgeGardenEnd[0], y - STREAM.bridgeGardenEnd[1]) > 3.5) n++; } return n; })()""".replace(
            'RASENECHT_IN(x, y)', "((x, y) => { let c = false; const G = STREAM.GARTEN; for (let i = 0, j = G.length - 1; i < G.length; j = i++) { const a = G[i], b = G[j]; if (a[1] > y !== b[1] > y && x < ((b[0] - a[0]) * (y - a[1])) / (b[1] - a[1]) + a[0]) c = !c; } return c; })(x, y)"))
        ck('no way leads through the fence (a hand’s breadth at the border at most)', aus < 12, str(aus))
        # a wall: long grass beside it, and the grass grows up to it – where nothing stands or lies against it (natur-stauden clears the place of a thing:
        # BWKARTE.dingAt 3; at the wooden house of today that is a good third of the walls)
        W = J("""(() => { const r = GRASS.footRects().find(q => q.pad && Math.abs(q.r.c[0] - BUILD.holzhaus.tf(...BUILD.holzhaus.rects[0].c0)[0]) < 0.01).r, a = (r.az * Math.PI) / 180; let hoch = 0, gras = 0, n = 0;
            for (const s of [-1, 1]) for (let t = -r.hx; t < r.hx; t += 0.25) { const d = r.hy + 0.12, x = r.c[0] + Math.sin(a) * t - Math.cos(a) * s * d, y = r.c[1] + Math.cos(a) * t + Math.sin(a) * s * d; if (BWKARTE.dingAt(x, y) > 2) continue; n++; hoch += BODENECHT.an(x, y)[2]; if (BWKARTE.codeAt(x, y) & 31) gras++; }
            return { hoch: hoch / n, gras: gras / n, n }; })()""")
        ck('along a wall the grass stands long, and it grows up to it', W['n'] >= 12 and W['hoch'] > 0.3 and W['gras'] > 0.8, json.dumps(W))
        # ---- June: a trodden place looks trodden
        zeit('sommer')
        E("GGANSICHT.geh('vogel', { sofort: true, ganz: true })")
        steps(3)
        E(f"GAME.orbit(215, 80, 9, [{garage[0]}, {garage[1]}, 0])")
        steps(5)
        F = J(f"({FELD})(0.47, 0.46, 0.53, 0.54)")
        wx = J("LAGE.nach(-5, 1)")
        E(f"GAME.orbit(215, 80, 9, [{wx[0]}, {wx[1]}, 0])")
        steps(5)
        R = J(f"({FELD})(0.47, 0.46, 0.53, 0.54)")
        ck('before the garage the ground is worn: brown, the lawn beside it green', F[0] > F[1] and R[1] > R[0] + 6, json.dumps([F, R]))
        J1 = J("BODENGLSL.U.uBoJ.value.toArray()")
        for name, a in {'tor': (2.4, 19.0, 185, -9), 'mitte': (1.0, -8, 200, -10), 'boden': (-2.5, 6, 150, -38), 'bach': (0, 14, 350, -10)}.items():
            fuss(*a)
            lib.shot(pg, OUT, 'juni_' + name)
        E("GGANSICHT.geh('vogel', { sofort: true, ganz: true })")
        steps(3)
        E("GAME.orbit(215, 32, 48, [2, -2, 0])")
        steps(5)
        lib.shot(pg, OUT, 'juni_vogel')
        ok, gl = lib.check_gl(pg, 16)
        ck('every program within 16 textures, none broken', ok, json.dumps({k: gl[k] for k in ('programs', 'maxFrag', 'maxVert', 'bad', 'broken')}))
        # ---- a building moved: the ground follows
        alt = J("(() => { const d = DOORS[BUILD.greenhouse.doors.map(e => e.key).find(k => !DOORS[k].label)]; return [d.hx, d.hy]; })()")
        E("GBAU.bestand('greenhouse', { dx: -9, dy: -4 })")
        steps(12)
        fertig()
        neu = [alt[0] - 9, alt[1] - 4]
        w1 = [E(f"{WEAR}({p[0]}, {p[1]}, 0.6)") for p in (alt, neu)]
        ck('the greenhouse moved: a new worn doorstep, the map worked out again', J("BODENECHT.jetzt().n") > n0 and w1[1] > 0.6, json.dumps([w1, J("BODENECHT.jetzt()")]))
        E("GBAU.bestand('greenhouse', null)")
        steps(12)
        fertig()
        # ---- planned things: a first faint track to a new house, none through a bed of a free form
        n1 = J("BODENECHT.jetzt().n")
        ids = J("""(() => { const add = (t, x, y, az) => { const p = LAGE.nach(x, y); return GBAU.add(t, p[0], p[1], { az: LAGE.az(az) }); };
            const a = [add('laube', -6, -3, 90), add('beet-frei', 1, -11, 90)]; GG.waehle && GG.waehle(null); return a; })()""")
        steps(30)
        fertig()
        G = J("""(() => { const L = GB3D.LIVE.get(IDS[0]), f = L.B.foot, a = (L.it.az * Math.PI) / 180, y = f.hy + (f.ver || 0) + 0.7, x = (f.door[0] + f.door[1]) / 2;
            const tuer = [L.it.x + x * Math.sin(a) - y * Math.cos(a), L.it.y + x * Math.cos(a) + y * Math.sin(a)];
            const P = GRASS.kahl().find(q => q.id === 'gbau:' + IDS[1]).P, m = P.reduce((s, p) => [s[0] + p[0] / P.length, s[1] + p[1] / P.length], [0, 0]);
            let imBeet = 0; for (const p of P) for (const t of [0, 0.3, 0.6]) imBeet = Math.max(imBeet, BODENECHT.an(m[0] + (p[0] - m[0]) * t, m[1] + (p[1] - m[1]) * t)[1]);
            return { tuer, imBeet, n: BODENECHT.jetzt().n }; })()""".replace('IDS', json.dumps(ids)))
        w2 = E(f"{WEAR}({G['tuer'][0]}, {G['tuer'][1]}, 0.6)")
        ck('a planned house gets a first faint track to its door, nobody walks through the planned bed', G['n'] > n1 and 0.08 < w2 < 0.6 and G['imBeet'] < 0.1, json.dumps([w2, G]))
        E("GGANSICHT.geh('vogel', { sofort: true, ganz: true })")
        steps(3)
        mi = J("LAGE.nach(-1, -5)")
        E(f"GAME.orbit(215, 42, 28, [{mi[0]}, {mi[1]}, 0])")
        steps(5)
        lib.shot(pg, OUT, 'juni_geplant')
        for i in ids:
            E(f"GBAU.remove({json.dumps(i)})")
        steps(12)
        fertig()
        # ---- October: fallen leaves
        zeit('herbst')
        J2 = J("BODENGLSL.U.uBoJ.value.toArray()")
        ck('leaves on the ground in October, none in June', J1[0] == 0 and J2[0] > 0.15, json.dumps([J1, J2]))
        for name, a in {'baum': (-5.5, -18.5, 215, -28), 'bach': (0, 14, 350, -10)}.items():
            fuss(*a)
            lib.shot(pg, OUT, 'oktober_' + name)
        shader = [e for e in errs if 'Shader Error' in e or 'WebGLProgram' in e]
        ck('no shader error in the console', not shader, ' | '.join(e[:300] for e in shader[:2]))
    except Exception as ex:
        ck('the test ran to its end', False, repr(ex)[:300])
    ck.errors(errs, ignore=('Texture marked for update', 'Failed to load resource'))
sys.exit(ck.done())
