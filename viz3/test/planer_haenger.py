# planer/ladegewicht: what holds the page up when somebody works in an open garden – counted, not timed (docs/planer/tempo.md). The browser counts as an office laptop that makes its
# drawing programs beside the page (tools/planer/tempo_zaehler.js).
#   vorlage   a garden is laid with a click: the page stands still for no drawing program, not for those of the shadows either – they come a moment later, and in the end all are there
#   weg       a thing goes again while its program is still being made: nobody waits for it for ever (every garden laid after that came up two seconds late)
import sys, os, json
HIER = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HIER)
import lib
port = int(sys.argv[1]); nur = lib.parts(('vorlage', 'weg')); ck = lib.Checks('planer_haenger'); errs = []; ZAEHLER = open(os.path.join(HIER, '..', '..', 'tools', 'planer', 'tempo_zaehler.js'), encoding='utf8').read()
RUHIG = 'GBAU.state.items.length > 5 && !GB3D.steigt() && !GGIDEEN.laeuft && !PROGRAMME.S.offen && !BLENDE.haelt'
with lib.browser() as b:
    def garten(mehr=''):
        ctx = b.new_context(viewport=dict(width=1280, height=631)); pg = ctx.new_page(); pg.on('pageerror', lambda e: errs.append('PAGEERR ' + str(e)))
        pg.add_init_script("window.TEMPO_OPT = { leer: true, programmMs: 400 }; try { localStorage.setItem('gp-willkommen', '1'); } catch (e) {}\n" + ZAEHLER)
        pg.goto(f'http://localhost:{port}/planer/garten.html?beispiel=eben&gg&novoegel' + mehr, wait_until='commit'); pg.wait_for_function('window.PAV_LOADED && window.ENTEIN && ENTEIN.stand.fertig && !ENTEIN.stand.laeuft && ENTEIN.stand.karten.length', timeout=200000, polling=200)
        try: pg.wait_for_function('!PROGRAMME.S.offen && !PROGRAMME.S.rest', timeout=60000, polling=200)
        except Exception: ck('the programs of the open garden are made', False, json.dumps(pg.evaluate('PROGRAMME.S')))
        return pg
    if 'vorlage' in nur:
        pg = garten()
        # (n: how often the shadows had been drawn when something was still on its way for the last time)
        pg.evaluate("(() => { const M = (window.M = { n: 0, war: 0 }); TEMPO.gewartet = 0; M.p = TEMPO.programme; M.aus = PROGRAMME.S.ausgelassen; setInterval(() => { if (PROGRAMME.S.offen) { M.war++; M.n = SCHATTENWAHL.state().n; } }, 5); })()")
        pg.locator('.gg-card', has_text='Modern').first.click()
        try: pg.wait_for_function('M.war && ' + RUHIG, timeout=60000, polling=200); ok = True
        except Exception: ok = False
        pg.wait_for_timeout(600); m = pg.evaluate('({ ...M, neu: TEMPO.programme - M.p, gewartet: TEMPO.gewartet, aus: PROGRAMME.S.ausgelassen - M.aus, schatten: SCHATTENWAHL.state().n, items: GBAU.state.items.length, offen: PROGRAMME.S.offen })'); was = json.dumps(m)
        ck('a garden is laid, and it asks for new drawing programs', ok and m['neu'] > 3, was); ck('… the page stands still for none of them', ok and m['gewartet'] == 0, was)
        ck('… and when the last one is there all shadows are drawn once more', ok and m['schatten'] > m['n'], was); pg.context.close()
    if 'weg' in nur:
        pg = garten()
        n = pg.evaluate('''(async () => { const m = new THREE.MeshStandardMaterial({ color: 0x884422 }); m.onBeforeCompile = s => void (s.fragmentShader += '\\n// gone again'); m.customProgramCacheKey = () => 'gone again';
          const k = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), m); k.frustumCulled = false; k.userData.noMerge = true; GAME.scene.add(k);
          for (let i = 0; i < 600 && !PROGRAMME.S.offen; i++) { DIRTY.frame = true; await new Promise(r => requestAnimationFrame(r)); } const n = PROGRAMME.S.offen; GAME.scene.remove(k); k.geometry.dispose(); m.dispose(); return n; })()''')
        pg.wait_for_timeout(1500); ck('a thing goes again while its program is being made: it is not waited for', n > 0 and pg.evaluate('PROGRAMME.S.offen') == 0, [n, pg.evaluate('PROGRAMME.S.offen')]); pg.context.close()
ck.errors(errs); ck.done()
