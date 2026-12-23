"""natur-wasser: looks at the water devices one by one, large – a sheet for the eye while building them.
    python3 tools/csp/cspserve.py 9230 viz3/dist &
    bash tools/browser_lock.sh python3 tools/garten/wasser_blick.py 9230 [name,name …]      -> out/wasser_blick/<name>.jpg"""
import sys, os, json, time, base64
ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'))
sys.path.insert(0, os.path.join(ROOT, 'viz3', 'test'))
import lib
# name: (type, options, front (degrees the camera stands off it), elevation, distance, height looked at)
B = {
    'brunnen-hand': ('vs-brunnen', {'produkt': 'pumpe-hand'}, 32, 16, 3.0, .55),
    'brunnen-solar': ('vs-brunnen', {'produkt': 'pumpe-solar'}, 28, 16, 3.0, .5),
    'brunnen-hww': ('vs-brunnen', {'produkt': 'pumpe-hww'}, 24, 12, 2.8, .5),
    'druck': ('vs-druck', {}, 24, 14, 2.3, .55),
    'filter-voll': ('vs-filter', {'stufen': 'voll'}, 16, 8, 4.2, 1.05),
    'filter-nah': ('vs-filter', {'stufen': 'trink'}, -24, 6, 2.0, 1.2),
    'filter-osmose': ('vs-filter', {'stufen': 'osmose', 'platz': 'haus'}, 10, 8, 4.0, 1.0),
    'tischfilter': ('vs-tischfilter', {}, 26, 14, 2.2, .85),
    'tank': ('vs-wassertank', {}, 28, 16, 2.4, .4),
    'erdtank': ('vs-erdtank', {}, 28, 24, 3.4, .2),
    'regentank': ('vs-regentank', {}, 30, 14, 4.2, .9),
    'badeofen': ('vs-warmwasser', {}, 28, 10, 5.0, 1.35),
    'badeofen-nah': ('vs-warmwasser', {'produkt': 'badeofen'}, 20, 8, 2.4, .8),
    'boiler': ('vs-warmwasser', {'produkt': 'boiler-15'}, 26, 10, 3.0, .9),
    'speicher': ('vs-warmwasser', {'produkt': 'speicher-100'}, 28, 12, 2.7, .6),
    'dusche-sonne': ('vs-dusche', {}, 28, 14, 4.4, 1.0),
    'dusche-kabine': ('vs-dusche', {'bauart': 'kabine'}, 20, 10, 5.0, 1.2),
    'spuele': ('vs-spuele', {}, 22, 22, 3.2, .8),
    'toilette': ('vs-toilette', {}, 30, 10, 5.6, 1.25),
    'toilette-tuer': ('vs-toilette', {}, 58, 14, 3.6, .9),
    'schilfbeet': ('vs-schilfbeet', {}, 30, 24, 5.6, .7),
    'zapf': ('vs-zapfstelle', {}, 30, 14, 2.6, .5),
    'zapf-frost': ('vs-zapfstelle', {'bauart': 'frost'}, 30, 14, 2.6, .5),
    'zapf-uhr': ('vs-zapfstelle', {'bauart': 'uhr'}, 30, 16, 2.4, .5),
    'tropf': ('vs-tropf', {}, 30, 26, 3.0, .05),
    'regner': ('vs-regner', {}, 30, 24, 1.3, .1),
    # the cheap ways
    'g-filter': ('vs-filter', {'stufen': 'klein'}, 16, 8, 3.8, 1.05),
    'g-gitter': ('vs-regentank', {'bauart': 'gitter'}, 30, 16, 4.0, .75),
    'g-sack': ('vs-dusche', {'bauart': 'sack'}, 32, 8, 4.4, 1.1),
    'g-klo': ('vs-toilette', {'huette': 'ohne', 'produkt': 'trenneinsatz'}, 30, 26, 2.4, .35),
    'g-klo2': ('vs-toilette', {'huette': 'ohne'}, 30, 20, 2.6, .5),
    'g-kanister': ('vs-kanister', {'zahl': '4'}, 28, 14, 2.6, .65),
    # with the water running (gg/gg_wasser.js)
    'lauf-pumpe': ('vs-brunnen', {'produkt': 'pumpe-hand'}, 40, 14, 2.0, .5),
    'lauf-spuele': ('vs-spuele', {}, 22, 26, 1.9, .95),
    'lauf-dusche': ('vs-dusche', {'bauart': 'kabine'}, 20, 8, 4.2, 1.2),
    'lauf-sonne': ('vs-dusche', {}, 28, 8, 3.6, 1.0),
    'lauf-zapf': ('vs-zapfstelle', {}, 34, 14, 1.7, .5),
    'lauf-regner': ('vs-regner', {}, 0, 12, 9, .8),
}
if __name__ == '__main__':
    port = sys.argv[1]
    nur = sys.argv[2].split(',') if len(sys.argv) > 2 else list(B)
    out = lib.out('wasser_blick')
    with lib.browser() as b:
        errs = []
        pg = lib.page(b, 900, 640, errs, tier='hoch')
        lib.boot(pg, port, '?szenario=gartenbau')
        E = pg.evaluate
        for _ in range(10): E('GAME.step(0.05)')
        E("CLOCK.t = Math.floor(CLOCK.t / 1440) * 1440 + 15 * 60 + 20; DN.update(true)")
        E("(() => { try { NPC.MOWER.g.visible = false } catch (e) {} })()")
        X, Y = -10, 6
        n0 = None
        for k in nur:
            typ, o, dreh, el, dist, z = B[k]
            t0 = time.time()
            E("GBAU.state.items.slice().forEach(i => GBAU.remove(i.id))")
            i = E(f"GBAU.add('{typ}', {X}, {Y}, {{ az: 270, o: {json.dumps(o)} }})")
            for _ in range(6): E('GAME.step(0.05)')
            E("(() => { let n = 0; try { while (window.BWKARTE && BWKARTE.site && BWKARTE.site.job && n < 20000) { BWKARTE.tick(); n++ } } catch (e) {} })()")
            E("window.GG && GG.waehle && GG.waehle(null); GBAU.select && GBAU.select(null)")
            # an item with az 270 has its front to the south (its local +y): the camera stands south of it, turned by `dreh`
            E(f"GAME.orbit({180 - dreh}, 30, {max(3, dist)}, [{X}, {Y}, {z}])")
            for _ in range(5): E('GAME.step(0.05)')
            if k.startswith('lauf-'):
                E(f'GGWASSER.auf({i})')
                if k == 'lauf-pumpe': E(f'GGWASSER.AN.get({i}).t = 0.42')     # the lever up, about to go down
                if k == 'lauf-regner': E(f'GGWASSER.AN.get({i}).t = 3.6')     # the throw across the picture
                for _ in range(5): E('GAME.step(0.05)')
            # the eye itself, set by hand (as tools/garten/bilder.py does): any height, any distance, 34 degrees wide
            jpg = E(f"""(() => {{ const P = GAME.P, a = {-dreh} * Math.PI / 180, e = {el} * Math.PI / 180, D = {dist} * 1.0, g = KERN.ground({X}, {Y}) || 0;
              window.CAM3.want = false; P.mode = 'walk'; P.x = {X} - Math.sin(a) * Math.cos(e) * D; P.y = {Y} - Math.cos(a) * Math.cos(e) * D; P.feet = g + {z} + Math.sin(e) * D - P.eyeH;
              P.yaw = {-dreh}; P.pitch = -{el}; P.body = P.yaw; window.FOVX = 34; try {{ GAME.shot(); }} finally {{ delete window.FOVX; }}
              return document.querySelector('#stage canvas').toDataURL('image/jpeg', 0.9); }})()""")
            open(os.path.join(out, k + '.jpg'), 'wb').write(base64.b64decode(jpg.split(',')[1]))
            q = json.loads(E(f"(() => {{ const L = GB3D.LIVE.get({i}); let n = 0, t = 0; L.group.traverse(o => {{ if (o.isMesh) {{ n++; t += o.geometry.attributes.position.count / 3 }} }}); return JSON.stringify([n, Math.round(t), GAME.R.info.programs.length]) }})()"))
            print(k, 'meshes', q[0], 'tris', q[1], 'programs', q[2], round(time.time() - t0, 1), 's', flush=True)
        print('errors', errs[:6])
    # all on one sheet
    from PIL import Image
    P = [Image.open(os.path.join(out, k + '.jpg')).resize((600, 427)) for k in nur]
    n = 3
    S = Image.new('RGB', (600 * n, 427 * ((len(P) + n - 1) // n)), 'white')
    for i, p in enumerate(P): S.paste(p, (600 * (i % n), 427 * (i // n)))
    S.save(os.path.join(out, 'blatt.jpg'), quality=88)
