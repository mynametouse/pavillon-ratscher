# guests and a garden party on any property (docs/planer/gaeste.md): the feature „Gäste“ of the other garden, on plots it has never seen. With the clicks of a visitor from „Werkzeuge“
# to the findings, then a remedy and the same party once more. The rules themselves: test/unit/planer_gaeste*.test.mjs, the feature as a whole: test/natur_gaeste.py.
#   hang      a slope of 15 per cent: the window, cars at the kerb, nobody in a wall, what stands on blocks, chairs or blankets, what a frame costs, a level area, everything gone afterwards
#   stufen    a garden on two levels: „Hier fehlen Stufen“, steps by one click, next time they walk down them
#   reihe     a house in a row, snow lying: everybody goes through the house into a garden in June, afterwards the snow lies there again
#   englisch  the three faces of the window in English, without a German word in them
#   handy     a phone held upright: the party is to be seen above the window, on foot below it, and so is the place a finding speaks of
#   bash viz3/planer/bauen.sh viz3/dist/planer && python3 viz3/test/run.py --serve planer_gaeste        one plot only: planer_gaeste:hang
import sys, os, re, json, time, subprocess
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import lib
port = sys.argv[1]
nur = lib.parts(['hang', 'stufen', 'reihe', 'englisch', 'handy'])
OUT = lib.out('planer_gaeste'); ck = lib.Checks('planer_gaeste'); errs = []
HIER = os.path.dirname(os.path.abspath(__file__)); j = lambda v: json.dumps(v, ensure_ascii=False)
def stopp(art, e, tb): print('FAIL stopped:', ' '.join(str(e).split())[:200] or art.__name__, flush=True); sys.__excepthook__(art, e, tb)
sys.excepthook = stopp
# one of the invented plots the designs are tried on (entw_muster.js)
def muster(name):
    js = f"import {{ paket }} from '{HIER}/unit/planer_gaeste_hilfe.mjs'; console.log(JSON.stringify(paket(process.argv[1])))"
    return subprocess.run(['node', '--no-warnings', '--input-type=module', '-e', js, name], capture_output=True, text=True, check=True).stdout
# the level plot, its lower half 1.8 m deeper, a bank of 2.4 m width between the two
def zwei_ebenen():
    p = json.load(open(os.path.join(HIER, '..', 'planer', 'beispiele', 'eben.json'))); p['bestand'] = [d for d in p['bestand'] if d['typ'] != 'weg']
    g = {'x0': -40, 'y0': -50, 'schritt': 1, 'nx': 81, 'ny': 101}; tief = lambda y: -round(180 * min(1, max(0, (-6.8 - y) / 2.4)))
    g['z'] = [tief(g['y0'] + k) for k in range(g['ny']) for _ in range(g['nx'])]; p['gelaende'].update(g); return json.dumps(p)
# somebody in something closed (whoever sits, gets up, is in the house or on the road does not count; a way opened for the party is one)
ZU = """(() => { const F = GGGAESTE.S.F, N = F.N, W = N.W; let n = 0; for (const a of F.G) { if (a.drin || !['geht', 'steht', 'wartet', 'moment', 'gruesst', 'grillt'].includes(a.zust)) continue;
  if (N.zu[N.zelle(a.x, a.y)] && W.zu.some(P => GBGAESTE.inP(P, a.x, a.y)) && !(N.durch || []).some(d => GBGAESTE.zurLinie(d.L, a.x, a.y) < 1.2)) n++; } return n; })()"""
MESH = "(() => { let n = 0; GAME.scene.traverse(o => { if (o.isMesh && /^(gast|fest|gartenfest)/.test(o.name + ' ' + (o.parent ? o.parent.name : ''))) n++; }); return n; })()"

with lib.browser() as b:
    # (birds ask for a new picture all the time: without a graphics card, in the browser GitHub has, they pile up)
    def auf(name, paket=None, mehr='', handy=False):
        ctx = b.new_context(viewport={'width': 390, 'height': 844}, is_mobile=True, has_touch=True) if handy else b.new_context(viewport={'width': 1280, 'height': 631}); lib.preset(ctx); pg = ctx.new_page(); errs.clear(); pg.set_default_timeout(120000)
        pg.on('pageerror', lambda e: errs.append('PAGEERR ' + str(e)[:300])); pg.on('console', lambda m: errs.append('CONSOLE ' + m.text[:300]) if m.type == 'error' else None)
        if paket: pg.route('**/planer/beispiele/eben.json', lambda r: r.fulfill(body=paket, content_type='application/json'))
        t0 = time.time(); pg.goto(f'http://localhost:{port}/planer/garten.html?beispiel={"eben" if paket else name}&gg&novoegel{mehr}', wait_until='load')
        pg.wait_for_function('window.PAV_LOADED', timeout=120000); pg.wait_for_function("document.body.dataset.gg === '1' && window.GBAU && GBAU.on", timeout=30000)
        print(name, 'loaded in', round(time.time() - t0, 1), 's', flush=True); return ctx, pg
    def seite(pg):
        E = pg.evaluate
        def J(js): return json.loads(E('JSON.stringify(' + js + ')'))
        def steps(n=4, dt=0.05):
            for _ in range(n): E(f'GAME.step({dt}); 0')
        def warte(cond, sec=90, dt=0.15):
            t0 = time.time()
            while time.time() - t0 < sec:
                if E(cond): return True
                steps(2, dt); time.sleep(0.05)
            return bool(E(cond))
        # the party worked out up to a minute, without watching
        def vor(minute): E(f"(() => {{ const F = GGGAESTE.S.F; F.wirt = null; GBGAESTE.durch(F, {minute}); F.E.length = 0; for (const f of GGGAESTE.S.figs) if (f) f.bz = undefined; }})(); 0"); steps(3)
        def fenster(): return E("(e => e && !e.hidden && e.getClientRects().length ? e.innerText : '')(document.getElementById('gggaeste'))")
        # … looked at every half second of it: how many of the guests have been where the condition holds until then (a: a guest out of doors, F: the party)
        def wer(minute, wo): return E(f"(() => {{ const F = GGGAESTE.S.F, D = new Set(); F.wirt = null; for (let m = F.min; m < {minute} && !F.ende; m += 0.4) {{ GBGAESTE.durch(F, m); for (const a of F.G) if (!a.drin && !['draussen', 'weg', 'faehrt'].includes(a.zust) && ({wo})) D.add(a.i); }} F.E.length = 0; for (const f of GGGAESTE.S.figs) if (f) f.bz = undefined; return D.size; }})()")
        # as a visitor opens it, chooses and invites – always the same afternoon
        def lade(fest, n, knopf='Werkzeuge'):
            E('GGGAESTE.S.immer = 7; 0')
            if not fenster(): pg.get_by_role('button', name=knopf).first.click(); pg.click('#ggpop [data-knopf=gaeste]')
            pg.click(f'#gggaeste [data-ga=fest][data-k={fest}]'); pg.click(f'#gggaeste [data-ga=n][data-n="{n}"]'); vorher = fenster(); E('window.FREEZE = true; 0'); pg.click('#gggaeste [data-ga=los]')
            return vorher, warte('GGGAFIG.S.da >= GGGAESTE.S.F.G.length', 120, 0.0001)
        def bild(name, x, y, d, z, yaw):
            E(f"(() => {{ window.CAM3 && (CAM3.want = false); const r = {yaw} * Math.PI / 180, g = KERN.ground({x}, {y}) || 0; GAME.view({x} + Math.sin(r) * {d}, {y} + Math.cos(r) * {d}, g + {z}, {yaw} + 180, -Math.atan2({z} - 0.9, {d}) * 57.3, 52); }})(); 0")
            steps(4, 0.03); lib.shot(pg, OUT, name)
        return E, J, steps, warte, vor, fenster, wer, lade, bild

    if 'hang' in nur:
        ctx, pg = auf('hang'); E, J, steps, warte, vor, fenster, wer, lade, bild = seite(pg)
        stand = "({ meshes: " + MESH + ", t: CLOCK.t, tag: DN.e0, wetter: WETTER.state().preset, da: GGGAFIG.S.da, autos: !!window.VKMOD, dinge: GBAU.state.items.length })"
        E('window.FREEZE = true; 0'); steps(3); erst = J(stand); progs = lib.progs_liste(pg); E('window.FREEZE = false; 0')
        ck('before the button nothing of it is there: no guest, no car', erst['meshes'] == 0 and erst['da'] == 0 and not erst['autos'], j(erst))
        text, da = lade('grill', 8)
        ck('„Werkzeuge“, „Gäste“: the window with nine occasions, nobody from the other garden among them', all(t in text for t in ('Kaffee am Nachmittag', 'Grillabend', 'Sommerfest über Nacht', 'Nachbarn', 'Einladen')) and not any(t in text for t in ('Hubert', 'Ronald', 'Rostbratwurst')), text[:200].replace('\n', ' '))
        ck('„Einladen“: eight are on their way', da and E('GGGAESTE.S.stand') == 'laeuft', J('GGGAFIG.S.da'))
        lib.page_shot(pg, OUT, 'hang-fenster')
        P0 = J('GGGAESTE.S.P0'); zu = 0; tun = set(); stehen = 0
        for m in list(range(17 * 60 + 32, 18 * 60 + 12, 5)) + list(range(18 * 60 + 20, 20 * 60, 20)):
            vor(m); zu += E(ZU); tun |= set(J("GGGAESTE.S.F.G.map(a => a.zust + ':' + (a.tun ? a.tun.art : ''))")); stehen = max(stehen, E("GGGAESTE.S.F.autos.filter(a => !a.rad && a.zust === 'steht').length"))
        ck('they come by car, the cars stand at the roadside', stehen >= 1 and warte("!!window.VKMOD && GGGAESTE.S.F.autos.filter(a => !a.rad && a.zust === 'steht').every(a => VKMOD.ready(a.typ))", 60, 0.001), f'{stehen}')
        weg = J("(() => { const S = GGGAESTE.S.F.strasse, W = GGGAESTE.S.welt.rand, drin = (x, y) => GBGAESTE.inP(W, x, y); return GGGAESTE.S.F.autos.filter(a => !a.rad && a.zust === 'steht').map(a => [+a.x.toFixed(1), +a.y.toFixed(1), drin(a.x, a.y)]); })()")
        ck('… outside of the garden, never in one another', not any(q[2] for q in weg) and all((a[0] - c[0]) ** 2 + (a[1] - c[1]) ** 2 > 16 for i, a in enumerate(weg) for c in weg[i + 1:]), j(weg))
        ck('everybody has come, nobody walks through a wall, a hedge or a tree', E('GGGAESTE.S.F.mess.kommt') == 8 and zu == 0, f"{E('GGGAESTE.S.F.mess.kommt')} {zu}")
        ck('they grill, sit, stand together and fetch themselves something', all(any(q.startswith(k) for q in tun) for k in ('grillt', 'steht:runde')) and any(q.split(':')[0] in ('sitzt', 'boden', 'liegt') for q in tun) and any(k in q for q in tun for k in ('holen', 'wurst')), ' '.join(sorted(tun))[:300])
        sitz = J('({ stuehle: GGGAESTE.S.P0.stuehle.length, decken: GGGAESTE.S.F.N.sitze.filter(s => s.decke).length })')
        ck('no seat in this garden: chairs from the house or blankets', sitz['stuehle'] + sitz['decken'] >= 4, j(sitz))
        # what stands on a slope stands level, its feet on the ground or on something that carries them
        U = J("(() => { const L = []; GAME.scene.traverse(o => { if (o.name === 'fest unterlage' && o.visible) L.push(o); }); return L.length; })()"); fall = max([q['g'] for q in P0['schief'] if q['was'] in ('tisch', 'grill')] or [0])
        ck('table and grill have blocks or slabs under their feet', U >= 1 and fall > 0.05, j([U, P0['schief']])[:300])
        steps(90, 0.033); k = J('({ ms: +GGGAESTE.S.ms.toFixed(2), netz: Math.round(GGGAESTE.S.netzMs) })'); neu = lib.progs_neu(progs, lib.progs_liste(pg))
        ck('a frame costs little, hardly any drawing program of its own', k['ms'] < 6 and len(neu) <= 20, f'{j(k)} {len(neu)}: ' + ' | '.join(neu)[:300])
        bild('hang-fest', P0['mi'][0], P0['mi'][1], 7, 2.4, 150)
        vor(21 * 60 + 50); steps(6, 0.2); ck('in the evening the fire burns under the string of lights', J('GGGAESTE.S.F.feuerAn && GGGASTIM.S.brennt')); lib.settle_light(pg); bild('hang-abend', P0['mi'][0], P0['mi'][1], 6.5, 2, 200)
        # „Gleich auswerten“, the findings, the remedy
        pg.click('#gggaeste [data-ga=gleich]'); L = J('GGGAESTE.S.L'); t = fenster()
        ck('„Gleich auswerten“: what the garden needs, in whole sentences', E('GGGAESTE.S.stand') == 'fertig' and 3 <= len([q for q in L if q.get('oben')]) <= 5 and all(len(q['text']) > 15 and 'undefined' not in q['text'] and 'NaN' not in q['text'] for q in L), ' | '.join(q['titel'] for q in L))
        ck('all have gone home', E('GGGAESTE.S.F.mess.geht') == 8 and E("GGGAESTE.S.F.autos.every(a => a.zust === 'weg')"), E('GGGAESTE.S.F.mess.geht'))
        ck('the table on blocks is one of them, with „Ebene Fläche anlegen“', 'Der Tisch steht auf Klötzen' in t and 'Ebene Fläche anlegen' in t, t[:300].replace('\n', ' ')); lib.page_shot(pg, OUT, 'hang-hinweise')
        n0 = E('GBAU.state.items.length'); pg.locator('#gggaeste [data-ga=hilf]', has_text='Ebene Fläche anlegen').first.click(); steps(4)
        q = J("GBAU.state.items.filter(i => i.typ === 'boden-eben').map(i => ({ x: i.x, y: i.y, z: [[0, 0], [1.2, 0], [-1.2, 0], [0, 1.2], [0, -1.2]].map(d => +KERN.ground(i.x + d[0], i.y + d[1]).toFixed(3)) }))")
        ck('one click makes the ground level there', E('GBAU.state.items.length') > n0 and len(q) == 1 and max(q[0]['z']) - min(q[0]['z']) < 0.02, j(q)); hinweise = J("GBAU.warnings.filter(w => w.lvl === 'rot' || w.lvl === 'fehler').map(w => w.text)"); ck('… and the planner has nothing against it', not hinweise, j(hinweise))
        pg.click('#gggaeste [data-ga=nochmal]'); warte('GGGAFIG.S.da >= GGGAESTE.S.F.G.length', 120, 0.0001); vor(19 * 60); P1 = J('GGGAESTE.S.P0')
        eben = E("(t => { const N = [[0.9, 0.4], [-0.9, 0.4], [0.9, -0.4], [-0.9, -0.4]].map(d => KERN.ground(t.x + d[0], t.y + d[1])); return Math.max(...N) - Math.min(...N); })(GGGAESTE.S.P0.tisch)")
        ck('„Noch einmal“: the table stands on the new level ground', eben < 0.1 and not any(e['was'] == 'tisch' for e in P1['schief']), f'{eben:.3f} {j(P1["schief"])[:200]}'); bild('hang-eben', P1['tisch']['x'], P1['tisch']['y'], 7, 2.6, 150)
        # gone, and seen from above again as in the beginning (on foot a light breeze goes, gg/gg_tageslicht.js: the pictures above were taken there)
        pg.click('#gggaeste [data-ga=zu]'); warte('GGGAFIG.S.da === 0', 20); E("GG.ansicht('vogel', { ganz: true, sofort: true }); 0"); steps(8, 0.1); nach = J(stand); anders = {k: [erst[k], nach[k]] for k in ('meshes', 't', 'tag', 'wetter', 'da') if (abs(erst[k] - nach[k]) > 1 if k == 't' else erst[k] != nach[k])}
        ck('closed: garden, hour, date and weather as before', not anders and not fenster(), j(anders)); ck.errors(errs); ctx.close()

    if 'stufen' in nur:
        ctx, pg = auf('two levels', zwei_ebenen()); E, J, steps, warte, vor, fenster, wer, lade, bild = seite(pg)
        # what they want is down there: a seat and a fire
        E("GBAU.add('sitzplatz', 0, -13, { az: 0, o: {} }); GBAU.add('feuerstelle', 5, -14, { az: 0, o: {} }); GG.waehle(null); 0"); _, da = lade('kaffee', 4); N = J("(GGGAESTE.S.F.N.durch || []).map(d => ({ art: d.art, x: d.x, y: d.y }))")
        H = next((d for d in N if d['art'] == 'hang'), None); ck('the lower part can be reached only down the bank', da and bool(H), j(N))
        n = wer(16 * 60 + 40, f"Math.hypot(a.x - {H['x']}, a.y - {H['y']}) < 1.2"); ck('they go down there all the same, all four over the same place', E('GGGAESTE.S.F.mess.kommt') == 4 and n == 4, n)
        pg.click('#gggaeste [data-ga=gleich]'); t = fenster(); ck('„Hier fehlen Stufen“, with a button', 'Hier fehlen Stufen' in t and 'Stufen anlegen' in t, t[:300].replace('\n', ' '))
        pg.locator('#gggaeste [data-ga=hilf]', has_text='Stufen anlegen').first.click(); steps(6); S = J("GBAU.state.items.filter(i => i.typ === 'boden-stufen').map(i => [i.x, i.y])"); ck('one click lays them into the bank', len(S) == 1 and -11 < S[0][1] < -4, j(S))
        pg.click('#gggaeste [data-ga=nochmal]'); warte('GGGAFIG.S.da >= GGGAESTE.S.F.G.length', 120, 0.0001); N2 = J("(GGGAESTE.S.F.N.durch || []).map(d => d.art)"); auf_ = wer(17 * 60, f"Math.hypot(a.x - {S[0][0]}, a.y - {S[0][1]}) < 1")
        ck('… and the next guests walk on them, all four, nothing is missing there any more', 'hang' not in N2 and auf_ == 4, j([N2, auf_])); bild('stufen', S[0][0], S[0][1], 6, 2.2, 200)
        pg.click('#gggaeste [data-ga=gleich]'); ck('the finding is gone', 'Hier fehlen Stufen' not in fenster(), ' | '.join(q['titel'] for q in J('GGGAESTE.S.L'))); ck.errors(errs); ctx.close()

    if 'reihe' in nur:
        ctx, pg = auf('house in a row', muster('reihe')); E, J, steps, warte, vor, fenster, wer, lade, bild = seite(pg)
        # the garden is being looked at in the snow
        schnee = lambda: J('[WETTER.state().preset, +WETTER.state().snowCover.toFixed(2)]'); E("WETTER.preset('schnee'); WETTER.snap(); 0"); vorher = schnee(); _, da = lade('kinder', 8); steps(1, 0.03)
        ck('a party in June: the snow is gone at once', vorher[1] > 0.5 and schnee() == ['heiter', 0], j([vorher, schnee()]))
        # (while they arrive, looked at twice in a second of the picture: who is on the way from the front door to the garden door)
        drin = wer(15 * 60 + 40, "F.N.durch.some(d => d.art === 'flur' && GBGAESTE.zurLinie(d.L, a.x, a.y) < 0.5)"); zu = falsch = 0
        for m in range(15 * 60 + 41, 16 * 60 + 40, 3):
            vor(m); zu += E(ZU); falsch += E("GGGAESTE.S.F.G.filter((a, i) => a.drin && GGGAESTE.S.figs[i] && GGGAESTE.S.figs[i].g.visible).length")
        ck('a house in a row: all eight are there, through the house, not through a wall; whoever is in the house is not to be seen', da and E('GGGAESTE.S.F.mess.kommt') == 8 and drin == 8 and zu == 0 and falsch == 0, f"{E('GGGAESTE.S.F.mess.kommt')} {drin} {zu} {falsch}"); P0 = J('GGGAESTE.S.P0'); bild('reihe', P0['mi'][0], P0['mi'][1], 5, 2.2, 160)
        pg.click('#gggaeste [data-ga=gleich]'); t = [q['titel'] for q in J('GGGAESTE.S.L')]; ck('the findings say so; the bathroom of the house is enough or not, but there is one', 'Nur durchs Haus in den Garten' in t and 'Keine Toilette' not in t, ' | '.join(t))
        pg.click('#gggaeste [data-ga=zu]'); steps(1, 0.03); ck('… and it lies again when the window is closed', schnee() == vorher, j(schnee())); ck.errors(errs); ctx.close()

    if 'englisch' in nur:
        ctx, pg = auf('l-form', mehr='&sprache=en'); E, J, steps, warte, vor, fenster, wer, lade, bild = seite(pg); pg.wait_for_function("window.SPRACHE && document.documentElement.lang === 'en'"); T = []
        def merke(): warte('true', 1); pg.wait_for_timeout(400); T.append(fenster())
        vorher, da = lade('grill', 4, 'Tools'); T.append(vorher); merke(); vor(19 * 60 + 10); steps(4); merke(); pg.click('#gggaeste [data-ga=gleich]'); pg.evaluate("document.querySelector('#gggaeste details').open = true"); merke(); pg.click('#gggaeste [data-ga=zettel]'); merke()
        deutsch = sorted({z.strip() for t in T for z in t.replace('TA Lärm', '').split('\n') if re.search(r'[äöüßÄÖÜ]|\b(der|die|das|und|ist|sind|Gäste|von|mit|Uhr|Platz|noch|ein|eine)\b', z)}); print('ENGLISH', ' / '.join(' '.join(t.split()) for t in T)[:1500])
        ck('the window in English: before, while it runs, the findings, the shopping list', da and len(T) == 5 and all(len(t) > 60 for t in T) and not deutsch, j(deutsch)[:500]); lib.page_shot(pg, OUT, 'englisch'); ck.errors(errs); ctx.close()
    # a phone held upright: the window makes room for the party (shell/css/gg_gaeste.css, gg/gg_ansicht.js daneben), above it from above, below it on foot
    if 'handy' in nur:
        ctx, pg = auf('l-form', handy=True); E, J, steps, warte, vor, fenster, wer, lade, bild = seite(pg)
        # a place of the garden in the browser's window: seen if the picture itself lies there and not a window or a button (a notice goes by itself)
        wo = lambda p: J(f"(() => {{ GAME.cam.updateMatrixWorld(); const v = GAME.cam.position.clone().set({p[0]}, (KERN.ground({p[0]}, {p[1]}) || 0) + 0.8, {-p[1]}).project(GAME.cam), q = document.querySelector('#stage canvas').getBoundingClientRect(), x = q.left + (v.x + 1) / 2 * q.width, y = q.top + (1 - v.y) / 2 * q.height, e = v.z < 1 && document.elementsFromPoint(x, y).find(q => !q.closest('.toast')); return {{ x: Math.round(x), y: Math.round(y), da: !!e && e.tagName === 'CANVAS' }}; }})()")
        rand = lambda: J("(r => [r.left, r.top, r.right, r.bottom].map(Math.round))(document.getElementById('gggaeste').getBoundingClientRect())"); passt = lambda r: r[0] >= 0 and r[1] >= 0 and r[2] <= 390 and r[3] <= 844
        pg.tap('#ggtop [data-gg=werkzeuge]'); pg.tap('#ggpop [data-knopf=gaeste]'); steps(1); r0 = rand(); _, da = lade('grill', 8); vor(19 * 60); steps(24, 0.1); mi = J('GGGAESTE.S.P0.mi'); r1 = rand(); q = wo(mi)
        ck('a phone: the window fits, before and while they are there', da and passt(r0) and passt(r1) and E('document.documentElement.scrollWidth') <= 390, j([r0, r1]))
        ck('… it lies below, the party is to be seen above it', q['da'] and q['y'] < r1[1] and r1[3] - r1[1] <= 360, j([q, r1])); lib.page_shot(pg, OUT, 'handy')
        ck('… and no word of keys to a finger', E("[...document.querySelectorAll('#gggaeste kbd')].every(e => !e.getClientRects().length)"))
        pg.tap('#gggaeste [data-ga=fuss]'); steps(24, 0.1); r2 = rand(); ck('on foot among them: a few lines at the top, the garden below', E('GAME.P.mode') == 'walk' and passt(r2) and r2[3] < 844 * 0.45 and E("document.elementFromPoint(195, 480).tagName") == 'CANVAS', j(r2)); lib.page_shot(pg, OUT, 'handy-fuss')
        pg.tap('#gggaeste [data-ga=fuss]'); steps(24, 0.1); q = wo(mi); ck('… and back up again', E('GAME.P.mode') == 'orbit' and q['da'] and q['y'] < rand()[1], j([q, rand()]))
        pg.tap('#gggaeste [data-ga=gleich]'); steps(4); L = J('GGGAESTE.S.L.map(q => q.oben && q.ort || null)'); i = next(k for k, o in enumerate(L) if o); pg.locator(f'#gggaeste [data-ga=zeig][data-i="{i}"]').tap(); steps(24, 0.1); q = wo(L[i]); r3 = rand()
        ck('a finding that is tapped: its place in the plan above the window', E('GAME.P.mode') == 'top' and q['da'] and q['y'] < r3[1] and passt(r3), j([q, r3]))
        nr = J("[...document.querySelectorAll('.gg-gaeste-m .n')].map(e => [+e.getAttribute('cx'), +e.getAttribute('cy')])"); ck('… and every number can be read, two findings at one place side by side', len(nr) >= 3 and all((a[0] - c[0]) ** 2 + (a[1] - c[1]) ** 2 > 400 for k, a in enumerate(nr) for c in nr[k + 1:]), j(nr))
        lib.page_shot(pg, OUT, 'handy-hinweis'); ck.errors(errs); ctx.close()
ck.done()
