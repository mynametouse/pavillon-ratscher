# v25-haerte (docs/features/v25-haerte.md): everything in „Garten planen“ used once, as an impatient person does it – every card of every shelf set, dragged,
# turned, every button of its properties pressed, deleted, undone and done again; saved and loaded, also drafts of V21 to V23; before and after, years,
# seasons, weather, night, on foot; every window opened and closed with Esc; a quarter of an hour of chance with a fixed beginning; the shop's window.
# A find is: anything the console says, a window that stays, a number that does not come back, something that grows and never goes.
#
# Two ways, the same script inside the page (viz3/test/nachbau/haerte_seite.js):
#   nachbau=…   the whole model in node, without a browser and without a picture – a click takes milliseconds, so everything is tried, several at a time
#   the others  a real browser: fewer steps, but real pointers, real CSS, real shaders, every thing drawn
#   python3 viz3/test/v25_haerte.py 8951 karten,1          one part (the number: which slice)
# Parts: nachbau=karten · nachbau=zufall · nachbau=wechsel · nachbau=speichern+alt+laden+lecks+fremd+zwei · nachbau=tueren · nachbau=bestand · nachbau=waldgarten · nachbau=rein (the catalogue alone, without the page) ·
#   nachbau=karten:um – the last cards first: what the time did not reach
#   karten,1 … karten,4 · speichern · wechsel · zufall · laden – several browser parts one after the other: laden+speichern+wechsel
import sys, os, json, time, subprocess, re
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import lib

port = sys.argv[1]
ARG = sys.argv[2] if len(sys.argv) > 2 else 'karten,1'
LISTE = [(t.partition(',')[0], t.partition(',')[2]) for t in ARG.split('+')]
TEIL, REST = LISTE[0]
HIER = os.path.dirname(os.path.abspath(__file__))
NB = os.path.join(HIER, 'nachbau')
OUT = lib.out('v25_haerte')
ck = lib.Checks('v25_haerte')


# ---------------------------------------------------------------- without a browser ----------------------------------------------------------------
def nachbau(was):
    """several runs side by side, each a slice of the work; their output goes into out/v25_haerte/<part>.txt, the finds are printed here"""
    N = int(os.environ.get('NACHBAU', '3'))
    minuten = os.environ.get('MINUTEN', '14')
    # readable names in what a fault says: the build of the test machine is squeezed (--min)
    dist = os.path.join(lib.ROOT, 'viz3', 'dist')
    if os.environ.get('CI'):
        subprocess.run([sys.executable, os.path.join(lib.ROOT, 'viz3', 'build.py'), '--fast'], cwd=lib.ROOT, check=True, stdout=subprocess.DEVNULL)
    L = []
    for t in was.split('+'):
        teil, _, w = t.partition(':')
        if teil == 'rein': L += [('rein', 'grenzen', '1/1'), ('rein', 'wahl', '1/2'), ('rein', 'wahl', '2/2'), ('rein', 'zufall', '1'), ('rein', 'zufall', '2')]
        elif teil == 'karten' and w == 'um': L += [('haerte', teil, f'{i + 1}/{N}:um') for i in range(N)]
        # (v26: every door of the garden of today opened and closed by a click, over the figure's shoulder and from its eyes)
        elif teil == 'tueren': L += [('tueren', 'klick', 'figur'), ('tueren', 'klick', 'augen')]
        # (v27: trees and buildings of today put right with the mouse, trees set as „steht schon da“, the page started anew: bestand.mjs)
        elif teil == 'bestand': L += [('bestand', 'klick', t) for t in ([w.replace(',', '+')] if w else ['baeume+plan+fuss', 'haeuser', 'setzen+arten'])]
        # (v27: the trees that stand already and the forest garden together, every island, the finished garden, the page started anew: waldgarten.mjs)
        elif teil == 'waldgarten': L.append(('waldgarten', 'klick', '1/1'))
        elif w: L.append(('haerte', teil, w))
        elif teil == 'zufall': L += [('haerte', teil, str(s + 1)) for s in range(N)]
        elif teil in ('karten', 'wechsel'): L += [('haerte', teil, f'{i + 1}/{N}') for i in range(N)]
        elif teil == 'alt': L += [('haerte', teil, v) for v in ('V21q', 'V22h', 'V23a', 'V23b', 'V24', 'V25b')]
        # (v26-haerte: the guard for whoever tidies up – every old plan loaded as V25b showed it, every thing of it touched, exchanged, taken back, saved)
        # (the plan of V25b holds every kind the older ones hold)
        elif teil == 'schutz': L += [('haerte', teil, v) for v in ('V21q:nur,V22h:nur,V23a:nur', 'V23b:nur,V24:nur,V25b:nur', 'V25b:1/3', 'V25b:2/3', 'V25b:3/3')]
        else: L.append(('haerte', teil, '1/1'))
    P = []
    for skript, teil, w in L:
        n = f"{'rein_' if skript == 'rein' else ''}{teil}_{w}".replace('/', '-').replace(':', '_').replace('=', '_').replace(',', '-')
        aus = os.path.join(OUT, n)
        env = dict(os.environ, MINUTEN=minuten, AUS=aus + '.json', PAV_DIST=dist)
        # (v27-zusammen: not all of them at once – five models of old plans, two to three gigabytes each, brought GitHub's machine down, and the job hung for forty minutes)
        while sum(q[4].poll() is None for q in P) >= int(os.environ.get('ZUGLEICH', '4')): time.sleep(1)
        f = open(aus + '.txt', 'w')
        P.append((n, w, aus, f, subprocess.Popen(['node', '--no-warnings', '--max-old-space-size=4000', os.path.join(NB, skript + '.mjs'), teil, w], cwd=lib.ROOT, env=env, stdout=f, stderr=subprocess.STDOUT)))
    n = 0
    for teil, w, aus, f, p in P:
        try: rc = p.wait(timeout=(int(float(minuten)) + 14) * 60)
        except subprocess.TimeoutExpired: p.kill(); rc = 'Zeit um'
        f.close()
        text = open(aus + '.txt', errors='replace').read()
        i = text.find('\nFUND')
        ende = re.search(r'^ENDE (.*)$', text, re.M)
        E = json.loads(ende.group(1)) if ende else {}
        n += E.get('n', 0)
        print(f'--- {teil}: {json.dumps(E, ensure_ascii=False)[:500]}', flush=True)
        for t in re.findall(r'^(?:V2.*Entwurf|Gute Aufst|Kräuter|Wiese|Baumhaus).*$', text, re.M): print('   ', t[:230], flush=True)
        if i >= 0: print(text[i:i + 12000], flush=True)
        if not ende: print(text[-3000:], flush=True)
        ck(f'{teil}: nothing found', rc == 0 and ende, f"{E.get('n', 0)} acts, {E.get('funde', '?')} finds, exit {rc}")
        # what is alive after everything has been cleared away: no more than at the beginning, a little for what is kept to be quick
        v, m = E.get('vorher'), E.get('nachher')
        if v and m:
            ck(f'{teil}: what is taken away is gone (objects, geometries, textures)', m['objekte'] <= v['objekte'] * 1.15 + 80 and m['geometrien'] <= v['geometrien'] * 1.25 + 120 and m['texturen'] <= v['texturen'] * 1.4 + 60,
               json.dumps({k: [v[k], m[k]] for k in v}))
    print('acts together', n, flush=True)


if TEIL.startswith('nachbau='):
    nachbau(ARG[len('nachbau='):])
    ck.done()


# ---------------------------------------------------------------- in a real browser ----------------------------------------------------------------
W, HO = 1280, 631   # Falko's window
KOPF = ''.join(open(os.path.join(NB, f), encoding='utf8').read() + '\n;' for f in ('haerte_seite.js', 'haerte_teile.js')) + '\n0'
SUCHE = '?modus=garten&gg=1&bauphase=0&lage=echt'
MIN = float(os.environ.get('MINUTEN', '12' if len(LISTE) == 1 else '7'))
FERTIG = time.time() + MIN * 60


def zeige(F):
    for f in F[:40]:
        print(f"\nFUND {f['art']} ({f['n']}x): {f['was']}\n     {f['mehr']}\n     Weg: {' → '.join(f['weg'][-8:])}", flush=True)


with lib.browser() as b:
    errs = []
    pg = lib.page(b, W, HO, errs, tier='mittel')
    pg.set_default_timeout(120000)
    pg.emulate_media(reduced_motion='reduce')   # every change of view is a cut
    E = pg.evaluate
    J = lambda js: json.loads(pg.evaluate('JSON.stringify(' + js + ')'))

    def an(lass=False):
        """the page loaded (again), the script inside, the garden mode ready"""
        lib.boot(pg, port, SUCHE)
        pg.wait_for_function("!!(window.GPLAN && GPLAN.ready)", timeout=300000, polling=1000)
        E(KOPF)
        s = E(f"HAERTE.start({'true' if lass else 'false'})")
        E("HAERTE.speicher = () => performance.memory ? Math.round(performance.memory.usedJSHeapSize / 1e6) + ' MB' : ''; 0")
        print('ready', json.dumps(s, ensure_ascii=False), flush=True)
        return s

    def bild(name):
        lib.page_shot(pg, OUT, name)

    def lauf(teil, wahl, minuten):
        """a part inside the page → its result; what it says is printed line by line"""
        r = E(f"HAERTE.lauf({json.dumps(teil)}, {json.dumps(wahl)}, {minuten}).then(r => {{ const q = Object.assign({{}}, r); if (q.speicher) q.speicher = 0; return JSON.stringify(q); }})")
        for z in J("HAERTE.zeilen.splice(0)"): print(z, flush=True)
        return json.loads(r)

    def funde(was):
        F = J("HAERTE.funde.splice(0)")
        zeige(F)
        ck(f'{was}: nothing found', not F, f"{E('HAERTE.n')} acts so far, {len(F)} finds")

    def gl(was):
        ok, r = lib.check_gl(pg, 16)
        ck(f'{was}: no broken shader, 16 textures per shader kept', ok, json.dumps(r)[:400])

    try:
        for TEIL, REST in LISTE:
            FERTIG = time.time() + MIN * 60
            print('=====', TEIL, REST, flush=True)
            an()
            if TEIL == 'karten':
                i, n = int(REST or 1), 4
                L = json.loads(E("HAERTE.regale().then(L => JSON.stringify(L))"))
                O = J("HAERTE.plaetze(6)")
                # one of every group first, then the next of every group …: what the time does not reach is not all of one kind
                G = {}
                for e in L: G.setdefault((e['fach'], e['ort'], e['gruppe']), []).append(e)
                R = [g[k] for k in range(max(len(g) for g in G.values())) for g in G.values() if k < len(g)]
                M = R[i - 1::n]
                z0 = J("HAERTE.zaehl()")
                print(len(L), 'cards,', len(M), 'in this slice; alive', json.dumps(z0), flush=True)
                k = 0
                for e in M:
                    if time.time() > FERTIG: break
                    t = time.time()
                    r = json.loads(E(f"HAERTE.karte({json.dumps(e)}, {json.dumps(O[k % len(O)])}, {{ max: 4, bild: true, kurz: true }}).then(r => JSON.stringify(r || null))"))
                    k += 1
                    f = E("HAERTE.funde.length")
                    print(f"{k}/{len(M)} {' / '.join(x for x in (e['fach'], e['ort'], e['gruppe'], e['name']) if x)} · {(r or {}).get('art')} · {round(time.time() - t, 1)} s{' · FUNDE ' + str(f) if f else ''}", flush=True)
                    if k in (3, 12): bild(f'karten_{i}_{k}')
                z1 = J("HAERTE.zaehl()")
                print('alive', json.dumps(z1), flush=True)
                ck('cards tried', k >= 30, f'{k} of {len(M)}')
                ck('what is taken away is gone', z1['objekte'] <= z0['objekte'] * 1.15 + 80 and z1['geometrien'] <= z0['geometrien'] * 1.3 + 150, json.dumps([z0, z1]))
                funde('cards')
                gl('cards')

            elif TEIL == 'speichern':
                r = lauf('voll', '1', 10)
                soll = r['soll']
                bild('voller_plan')
                funde('a plan with one of everything')
                an(lass=True)
                lauf('istDa', json.dumps(soll, ensure_ascii=False), 5)
                E("GAME.shot(); 0")
                bild('neu_geladen')
                funde('loaded again')
                gl('one of everything')
                A = json.load(open(os.path.join(HIER, 'unit', 'fixtures', 'entwuerfe_alt.json'), encoding='utf8'))
                for v in ('V21q', 'V22h') if time.time() < FERTIG + 600 else ('V21q',):
                    E(f"localStorage.setItem('pav-gbau-v1', {json.dumps(json.dumps(A[v]['plan'], ensure_ascii=False))}); 0")
                    an(lass=True)
                    lauf('alt', json.dumps(A[v]['plan'], ensure_ascii=False), 5)
                    bild('alt_' + v)
                    funde(f'a plan of {v}')
                # two windows of the page at once, and earlier states taken back
                an()
                lauf('zwei', '1', 4)
                funde('two windows, earlier states')
                # to look at: the drafts' menu with its earlier states, and what stands on the shelf „draußen“ out on the lawn
                E('''(O => { const d = [['giesskanne', 0, 0], ['zinkeimer', 0.7, 0.2], ['tontopf', 1.2, -0.3], ['holzeimer', -0.7, 0.3], ['milchkanne', -1.2, -0.2], ['emailletopf', 0.4, 0.9], ['schneidebrett', -0.4, 0.9], ['teetablett', 1.1, 0.8]];
                    for (const [id, x, y] of d) GGEINR.setzeFrei(id, O[0][0] + x, O[0][1] + y, 200); GGSTAENDE.merke(); })''' + f"({json.dumps(J('HAERTE.plaetze(2)'))})")
                E("HAERTE.ruhe(6)")
                n = E("GBAU.state.items.length"); ck('small things for outdoors stand on the lawn', n == 8, f'{n} of 8')
                # (from where a person stands, two and a half metres before them)
                E("GG.waehle(null); GG.ansicht('fuss')"); E("HAERTE.lande()")
                E("(it => { GAME.P.x = it.x; GAME.P.y = it.y - 2.6; GAME.P.yaw = 0; GAME.P.pitch = -24; })(GBAU.state.items[0]); for (let i = 0; i < 12; i++) GAME.step(0.05); GAME.shot(); 0")
                bild('draussen_auf_dem_rasen')
                E("GG.ansicht('vogel')"); E("HAERTE.lande()")
                pg.click('#ggtop [data-gg=entwplus]'); E("HAERTE.ruhe(2)")
                pg.click('#ggpop .gg-staende > summary'); E("HAERTE.ruhe(2)")
                r = J("(e => ({ offen: !!e && e.open, zeilen: [...document.querySelectorAll('#ggpop .gg-stand')].map(l => l.textContent) }))(document.querySelector('#ggpop .gg-staende'))")
                ck('the drafts’ menu lists the earlier states', r['offen'] and len(r['zeilen']) >= 1 and all('Zurückholen' in z for z in r['zeilen']), json.dumps(r, ensure_ascii=False)[:300])
                bild('staende')

            elif TEIL == 'heil':
                # (v26: with the worker that draws the gardens, which the replica does not have)
                lauf('heil', '1', 9)
                bild('heil')
                funde('what was broken once')
                gl('what was broken once')

            elif TEIL == 'zufall':
                E("HAERTE.bild = 12; 0")
                r = lauf('zufall', REST or '5', MIN)
                print('chance', json.dumps({k: r.get(k) for k in ('saat', 'schritte', 'sek', 'vorher', 'nachher')}), flush=True)
                bild('zufall_ende')
                funde('chance')
                gl('chance')

            elif TEIL == 'laden':
                lauf('laden', '1', 6)
                funde('the till')
                # with a real mouse and a real key, on foot, the mouse caught by the game before (that was the fault Falko met)
                K = "{ R: { U: { name: 'Markt', id: 'haerte' } }, K: { i: 1, walker: false } }"
                if E("GBAU.on"): E("GBAU.exit(); 0")
                E("GAME.go('garten'); for (let i = 0; i < 6; i++) GAME.step(0.05); 0")
                da = "(e => !!e && !e.hidden && e.getClientRects().length > 0)(document.getElementById('kassepanel'))"
                for w in ('Kreuz', 'Escape'):
                    E(f"HUD.lockNow && HUD.lockNow(); 0"); time.sleep(0.5)
                    E(f"LKAUF.zurueck(true); LKAUF.nimm('brot', 1); LKAUF.bezahlen({K}); 0"); time.sleep(1.2)
                    auf, fang = E(da), E("!!(HUD.LOCK && HUD.LOCK.on)")
                    bild('kasse_' + w)
                    if w == 'Kreuz': pg.click('#kassepanel h3 button', timeout=20000)
                    else: pg.keyboard.press('Escape')
                    time.sleep(0.6)
                    ck(f'the window at the till closes ({w}), the mouse is free while it is open, the menu does not come instead', auf and not fang and not E(da) and not E("HUD.open"), json.dumps([auf, fang, E(da), E("HUD.open")]))
                    E("HUD.open && HUD.setMenu(false); 0")

            elif TEIL == 'wechsel':
                O = J("HAERTE.plaetze(6)")
                E(f"(O => {{ const h = GBAU.add('laube', O[0][0], O[0][1], {{ stufe: true }}); GBAU.add('beet-frei', O[1][0], O[1][1], {{}}); GBAU.add('gartenbank', O[2][0], O[2][1], {{}}); GPLAN.add(GPLAN.data.db.list.find(p => p.schicht === 'baum').id, O[3][0], O[3][1]); }})({json.dumps(O)})")
                E("HAERTE.ruhe(4)")
                # before and after, by the key, ten times in a row: the plan stands as it stood
                s0 = E("HAERTE.stand()")
                for k in range(10): pg.keyboard.press('v'); E("GAME.step(0.05); 0")
                E("GAME.shot(); HAERTE.pruefe('Vorher und Nachher')")
                ck('ten times before and after: the plan is what it was', E("HAERTE.stand()") == s0 and not E("GG.werkzeugAn('vorher')"), str(E("GG.werkzeugAn('vorher')")))
                # every season, every hour of the window, rain and snow, night – drawn once each
                Z = J("(() => { const L = []; for (const id of ['jahreszeit']) { const f = GG.funktionen().find(q => q.id === id); if (f) f.tu(); } return 1; })()")
                E("HAERTE.ruhe(2)")
                r = json.loads(E("HAERTE.fenster(() => GG.funktionen().find(q => q.id === 'jahreszeit').tu(), 'Jahreszeit und Uhr', { max: 60 }).then(r => JSON.stringify(r))"))
                print('season and clock', json.dumps(r, ensure_ascii=False), flush=True)
                E("GAME.shot(); HAERTE.pruefe('Jahreszeit und Uhr')")
                bild('wechsel_zeit')
                # on foot and back, five times
                for k in range(5):
                    pg.click('#gghebel [data-v=fuss]'); E("HAERTE.lande()"); E("for (let i = 0; i < 8; i++) GAME.step(0.05, 1, 0.2); GAME.shot(); HAERTE.pruefe('zu Fuß')")
                    pg.click(f"#gghebel [data-v={'plan' if k % 2 else 'vogel'}]"); E("HAERTE.lande()"); E("GAME.shot(); HAERTE.pruefe('wieder oben')")
                ck('five times on foot and back: the plan is what it was', E("HAERTE.stand()") == s0)
                if E("GG.ansichtNow() !== 'vogel'"): pg.click('#gghebel [data-v=vogel]'); E("HAERTE.lande()")
                funde('views and seasons')
                # every window of „Werkzeuge“ with a real click, closed with a real Esc: nothing stays, never the menu
                F = [f for f in J("GG.funktionen().map(f => [f.id, f.name])")]
                for id_, name in F:
                    if time.time() > FERTIG: print('time is up before', id_, flush=True); break
                    try:
                        if id_ in ('listen', 'hinweise', 'entwplus', 'hilfe', 'neu', 'jahreszeit'): E(f"GG.funktionen().find(q => q.id === {json.dumps(id_)}).tu(); 0")
                        else:
                            # (V44, V52, V60: some have their place at the top, in „Was ist neu?“ or in the search only, the window „Werkzeuge“ does not name them)
                            pg.click('#ggtop [data-gg=werkzeuge]'); dort = E(f"!!document.querySelector('#ggpop [data-w={id_}], #ggpop [data-knopf={id_}], #ggwerk [data-w={id_}], #ggwerk [data-knopf={id_}]')"); pg.keyboard.press('Escape')
                            if dort: lib.werkzeug(pg, id_)
                            else: E(f"GG.funktionen().find(q => q.id === {json.dumps(id_)}).tu(); 0")
                        E("HAERTE.ruhe(3)"); E("HAERTE.lande()"); E("GAME.shot(); 0")
                        offen = J("[...HAERTE.offen()].filter(k => !HAERTE.ruhig.has(k))")
                        v = E("GG.ansichtNow()")
                        E(f"HAERTE.pruefe({json.dumps('Fenster ' + name)}); 0")
                        n = 0
                        while n < 5 and (J("HAERTE.rest()") or E("!!GG.fenster")):
                            pg.keyboard.press('Escape'); n += 1
                            E("HAERTE.ruhe(2)"); E("HAERTE.lande()")
                            if E("HUD.open"): break
                        rest = J("HAERTE.rest()")
                        menue = E("HUD.open")
                        ck(f'„{name}“ opens and goes with Esc', not rest and not menue and not E("!!GG.fenster"), json.dumps({'offen': offen, 'Esc': n, 'rest': rest, 'Menü': menue, 'Ansicht': v}, ensure_ascii=False))
                        if menue: E("HUD.setMenu(false); 0")
                        if E(f"GG.werkzeugAn({json.dumps(id_)})"): E(f"GG.tue({json.dumps(id_)}); 0")
                        if E("GG.ansichtNow() !== 'vogel'"): pg.click('#gghebel [data-v=vogel]'); E("HAERTE.lande()")
                        E("GG.waehle(null); HAERTE.ruhe(1)")
                    except Exception as e:
                        ck(f'„{name}“ opens and goes with Esc', False, repr(e)[:300])
                        E("HAERTE.esc('nach Fehler').then(() => 0)")
                funde('windows')
                gl('views, seasons, windows')
            else:
                ck('known part', False, ARG)
    except Exception as e:
        import traceback; traceback.print_exc()
        ck('the test ran through', False, repr(e)[:400])
        try: funde('until then')
        except Exception: pass
    ck.errors([e for e in errs if '404' not in e])
    ck.done()
