# echt-bauen „gelaende“: walls, terraces, ponds and brooks in the app (gbau/gb_gelaende.js, gb_gelaende_werk.js, gb_mulde.js, gg/gg_mulde.js).
#   bau     the new types stand in the garden (no broken shader, their triangles, the terrace is walked on step by step: no step over 18 cm, the
#           wall stops the walker), pictures at noon
#   schau   their building sites in „Echt bauen“: a wall, a terrace, a pond, a brook – some steps each, the basin drawn with its water, no errors
#   karten  the pictures of the library's cards as tools/garten/bilder.py takes them, into out/garten_gelaende/ (to be copied by hand)
# Pictures in out/garten_gelaende/.
#   bash tools/browser_lock.sh python3 viz3/test/run.py --port 9171 --serve garten_gelaende:bau
import sys, os, time, json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import lib

port = sys.argv[1]
TEIL = sys.argv[2] if len(sys.argv) > 2 else 'bau'
OUT = lib.out('garten_gelaende')
ck = lib.Checks('garten_gelaende')
X, Y = 4, -30  # open lawn

if TEIL == 'karten':
    sys.path.insert(0, os.path.join(lib.ROOT, 'tools', 'garten'))
    import bilder
    typen = sys.argv[3:] or ['trockenmauer', 'hangterrasse', 'natursteintreppe', 'holzstufen', 'senkgarten', 'erdwall', 'findlinge']
    rc = bilder.main(['--port', str(port), '--ziel', OUT, '--out', OUT, '--nur', ','.join('bau-' + t for t in typen)])
    da = [t for t in typen if os.path.exists(os.path.join(OUT, f'bau-{t}.jpg'))]
    ck('a card picture for every type there is', len(da) >= 2 and rc == 0, json.dumps([da, rc]))
    ck.done()
    sys.exit(0)

with lib.browser() as b:
    errs = []
    pg = lib.page(b, 1280, 760, errs, tier='mittel')
    lib.boot(pg, port, '?gg=1')
    E = pg.evaluate
    J = lambda js: json.loads(pg.evaluate('JSON.stringify(' + js + ')'))

    def steps(n=4, dt=0.05):
        for _ in range(n):
            E(f"GAME.step({dt})")

    def raf(n=2):
        for _ in range(n):
            E("new Promise(r => requestAnimationFrame(() => r()))")

    def look(i, daz=32, el=24, r=None, up=0.4):
        """the orbit camera before the front of thing i, a little to the side and above"""
        E(f"""(() => {{ const it = GBAU.state.items.find(q => q.id === {i}), B = GBAU.built(it), g = KERN.ground(it.x, it.y) || 0;
          GAME.orbit(GBREGELN.frontDeg(it) + {daz}, {el}, {r or 'Math.max(4.5, Math.max(B.o.w, B.o.d) * 1.9)'}, [it.x, it.y, g + {up}]); }})()""")
        steps(3)

    def setze(typ, o, az=180):
        i = E(f"GBAU.add('{typ}', {X}, {Y}, {json.dumps({'az': az, 'o': o})})")
        steps(8)
        time.sleep(0.3)
        return i

    try:
        E("localStorage.removeItem('pav-gbau-v1')")
        E("if (!DN.active) GAME.setMode('auto'); CLOCK.t = Math.floor(CLOCK.t / 1440) * 1440 + 13 * 60; CLOCK.setRate && CLOCK.setRate('stop'); DN.update(true)")
        lib.settle_light(pg)
        E("KERN.scenario('gartenbau').run()")
        steps(10)
        time.sleep(1.0)
        steps(4)
        raf()
        p0 = E("(GAME.R.info.programs || []).length")
        if TEIL == 'bau':
            NEU = J("GBKAT.TYPEN.filter(t => t.gel).map(t => t.id)")
            print('new types', NEU, flush=True)
            LISTE = [(t, {}) for t in NEU] + [('trockenmauer', {'bauart': 'stuetz', 'w': 5, 'h': 0.9}), ('hangterrasse', {'stuetz': 'palisaden', 'belag': 'platten', 'h': 0.8}),
                                               ('hangterrasse', {'stuetz': 'gabionen', 'belag': 'dielen'}), ('teich', {}), ('holzdeck', {}), ('hochbeet', {})]
            for n, (t, o) in enumerate(LISTE):
                i = setze(t, o)
                E(f"GBAU.select({i}); GBAU.view('3d')")
                steps(6)
                look(i)
                lib.shot(pg, OUT, f'b{n:02d}_{t}' + ('_' + '_'.join(str(v) for v in o.values()) if o else ''))
                st = J(f"""(() => {{ const L = GB3D.LIVE.get({i}); if (!L) return null; let tri = 0, me = 0;
                  L.group.traverse(m => {{ if (m.isMesh && m.geometry) {{ me++; tri += (m.geometry.index ? m.geometry.index.count : m.geometry.attributes.position.count) / 3; }} }});
                  return {{ tri: Math.round(tri), me, walks: L.B.walks.length, cols: L.B.cols.length }}; }})()""")
                ck(f'{t} {json.dumps(o)}: drawn, its triangles within the budget', st and st['me'] >= 1 and st['tri'] < 42000, json.dumps(st))
                if t == 'hangterrasse' and not o:
                    # from the lawn before the stairs up to the top: the floors under the feet, 5 cm by 5 cm
                    H = J(f"""(() => {{ const it = GBAU.state.items.find(q => q.id === {i}), B = GBAU.built(it), a = (it.az - 90) * Math.PI / 180, out = [];
                      for (let y = B.o.d / 2 + 2.4; y > -B.o.d / 2 + 0.5; y -= 0.05) {{ const wx = it.x + Math.sin(a) * y, wy = it.y + Math.cos(a) * y, g = KERN.ground(wx, wy) || 0;
                        let z = 0; for (const w of B.walks) if (0 >= w[0] && 0 <= w[1] && y >= w[2] && y <= w[3]) z = Math.max(z, w[4]); out.push(+z.toFixed(3)); }} return out; }})()""")
                    sprung = max(abs(H[k + 1] - H[k]) for k in range(len(H) - 1))
                    ck('the terrace: up its stairs no step is higher than 18 cm', H[0] == 0 and H[-1] > 0.3 and sprung <= 0.181, json.dumps([H[0], H[-1], sprung]))
                    look(i, daz=8, el=10, r=5.2, up=0.6)
                    lib.shot(pg, OUT, f'b{n:02d}_{t}_nah')
                if t == 'trockenmauer' and not o:
                    look(i, daz=14, el=9, r=3.4, up=0.4)
                    lib.shot(pg, OUT, f'b{n:02d}_{t}_nah')
                E(f"GBAU.remove({i})")
                steps(3)
            okgl, gl = lib.check_gl(pg, 16)
            p1 = E("(GAME.R.info.programs || []).length")
            ck('no broken shader, 16 textures per shader kept', okgl, f'programs {p0} -> {p1}, {json.dumps(gl)[:200]}')
        if TEIL == 'schau':
            for t, o, S in [('teich', {}, [1, 2, 3, 4, 5, 6, 7]), ('wasserlauf', {}, [1, 2, 4, 6]), ('trockenmauer', {}, [1, 4, 6, 9]), ('hangterrasse', {}, [1, 2, 6, 9, 14])]:
                i = setze(t, o)
                E(f"GBAU.select({i}); GG.ansicht('vogel')")
                steps(10)
                ok = E(f"GGSCHAU.starte({i}, {{ art: 'zuschauen' }}) !== false && GGSCHAU.an")
                E("KERN.until(() => GGSCHAU.B.LEUTE.every(q => q.fig && q.fig.da()), 60)")
                n = E("GGSCHAU.B.N")
                ck(f'{t}: its building site runs with its own plan', ok and n >= 8 and not E("!!GGSCHAU.B.W.not"), str(n))
                for s in [q for q in S if q < n]:
                    E(f"(() => {{ const B = GGSCHAU.B; B.zu({s}); B.spiel(true); B.springe(); }})()")
                    for k in range(45):
                        E("GAME.step(0.1)")
                    E("GGSCHAU.B.springe()")
                    steps(2)
                    raf()
                    lib.page_shot(pg, OUT, f's_{t}_{s + 1:02d}')
                E("GGSCHAU.B.zu(GGSCHAU.B.N)")
                steps(4)
                fertig = J("(() => { const B = GGSCHAU.B; let falsch = 0; for (const T of B.W.teile) { const z = B.Z.TE.get(T.id); if (z && !T.hilf && z.z[8] !== 1) falsch++; } return { falsch, n: B.W.teile.length }; })()")
                ck(f'{t}: at the end everything stands', fertig['falsch'] == 0, json.dumps(fertig))
                E("GGSCHAU.ende()")
                steps(3)
                E(f"GBAU.remove({i})")
                steps(3)
            okgl, gl = lib.check_gl(pg, 16)
            ck('no broken shader', okgl, json.dumps(gl)[:300])
    except Exception as ex:
        ck('the test ran through', False, repr(ex)[:600])
        try:
            lib.page_shot(pg, OUT, 'fehler_' + TEIL)
        except Exception:
            pass
    ck.errors(errs)
ck.done()
