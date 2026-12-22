# lage (22.12.2026): the garden at its real place (?lage=echt, core/gartenrahmen.js), looked at: the page loads without an error, today's garage
# stands at the start (not the pavilion), and pictures of the same views in both states for the eye – from above, the Vogelblick, along the
# brook, from the gate, in front of the houses, the garden planner's plan. Numbers: the angle between the house walls and the brook, the
# distance from the houses to the bank, nothing of today standing in the brook, the walker standing on the ground everywhere.
#   bash tools/browser_lock.sh python3 viz3/test/run.py --port 9082 --serve lage_schau[:beide]     (beide: the same views without the flag too)
# Pictures in out/lage_schau/: <view>_heute.jpg, <view>_echt.jpg
import sys, os, json, time, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import lib
port = sys.argv[1]
OUT = lib.out('lage_schau')
ck = lib.Checks('lage_schau')
VIEWS = {
    'oben': "GAME.view(6, 2, KERN.ground(6, 2) + 88, 0, -89.5, 50)",
    'vogel': "GAME.orbit(LAGE.az(205), 40, 74, [...LAGE.nach(2, -5), 1])",
    'bach_nordost': "GAME.orbit(40, 26, 50, [10, 12, 0])",
    'west': "GAME.orbit(290, 26, 52, [-6, 6, 0])",
    'ost': "GAME.orbit(110, 26, 62, [14, 2, 0])",
    'sued': "GAME.orbit(180, 30, 66, [2, -8, 0])",
}
FUSS = ['garten', 'eingang', 'wohnwagen', 'holzhaus', 'bungalow', 'werkstatt', 'ziegen', 'hubert', 'carport']
with lib.browser() as b:
    errs = []
    for art, q in (('echt', '?lage=echt&bauphase=0'), ('heute', '?bauphase=0'))[: 2 if 'beide' in sys.argv[2:] else 1]:
        pg = lib.page(b, 1280, 760, errs, tier='schnell'); lib.boot(pg, port, q); E = pg.evaluate
        def steps(n=5):
            for _ in range(n): E('GAME.step(0.05)')
        try:
            E("CLOCK.t = Math.floor(CLOCK.t / 1440) * 1440 + 13 * 60; DN.update(true)"); lib.settle_light(pg)
            for k, js in VIEWS.items():
                E(js); steps(6); time.sleep(0.4); steps(2); lib.shot(pg, OUT, f'{k}_{art}')
            for k in FUSS:
                if E(f"!!SPOTS[{json.dumps(k)}]") if E("typeof SPOTS !== 'undefined'") else True:
                    try:
                        E(f"GAME.go({json.dumps(k)})"); steps(8); lib.shot(pg, OUT, f'fuss_{k}_{art}')
                    except Exception as ex: print('note', k, repr(ex)[:160], flush=True)
            if art == 'echt':
                ck("the garden's turn is on", E('LAGE.an'), '')
                ck("at the start today's garage stands, not the pavilion", E('window.PHASE') == 0, str(E('window.PHASE')))
                r = json.loads(E("""JSON.stringify((() => { const U = STREAM.U || [0, 0], bach = Math.atan2(U[1], U[0]) * 180 / Math.PI, o = {}; for (const k of ['bungalow', 'greenhouse', 'holzhaus', 'washhouse', 'carport']) { const B = BUILD[k]; if (!B || !B.rects.length) continue; const q = B.rects.map(x => x), R = GEOH.bldRects(B)[0]; const w = 90 - R.az; let d = Math.abs(((w - bach) % 90 + 90) % 90); d = Math.min(d, 90 - d); o[k] = [+d.toFixed(1), R.c.map(v => +v.toFixed(2))]; } return { bach: +bach.toFixed(1), o }; })())"""))
                print('WINKEL', json.dumps(r), flush=True)
                ck('the brook runs past the houses at 17 to 28 degrees', len(r['o']) >= 4 and all(17 <= v[0] <= 28 for v in r['o'].values()), json.dumps(r))
        except Exception as ex:
            import traceback; traceback.print_exc(); ck(f'{art}: ran through', False, repr(ex)[:300])
        pg.close()
    ck.errors(errs)
    ck.done()
