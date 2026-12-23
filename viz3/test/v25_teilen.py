# v25-praxis: showing a draft to somebody (gg/gg_teilen.js) – with the real mouse at 1280 × 631, in two browsers that know nothing of each other:
#   the first lays out a ready-made garden and copies its link in the window of the drafts (nothing leaves the browser: no request is made for it) · the second opens that address: it
#   lands in the garden, the draft lies there as „Geteilt: …“ with every thing and plant in its place, its own draft is untouched, the address is clean again · the same link once more:
#   „hast du schon“ · a cut link: said, nothing changed · too large for a link: said, the file is named.
# There and back for all ready-made gardens and everything of the catalogue, broken and bad links: viz3/test/unit/v25_teilen.test.mjs.
#   bash tools/browser_lock.sh python3 viz3/test/run.py --port 9242 --serve v25_teilen
# Pictures in out/v25_teilen/.
import sys, os, json, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import lib

port = sys.argv[1]
OUT = lib.out('v25_teilen')
ck = lib.Checks('v25_teilen')
W, H = 1280, 631
# a draft as one can compare it: kind, place to a centimetre, choices
DRAFT = """(k => { const e = GGDATEI.paket([k]).entwuerfe[0], r = v => Math.round(v * 100) / 100, s = o => JSON.stringify(Object.keys(o).sort().map(q => [q, o[q]]));
  return { name: e.name, n: e.items.length, p: e.pflanzen.length, d: e.items.map(i => [i.typ, r(i.x), r(i.y), r(i.az), s(i.o)].join('|')), pf: e.pflanzen.map(q => [q.id, r(q.x), r(q.y)].join('|')) }; })"""

def werkzeuge(pg):
    E = pg.evaluate
    J = lambda js: json.loads(pg.evaluate('JSON.stringify(' + js + ')'))

    def steps(n=4, dt=0.05):
        for _ in range(n):
            E(f"GAME.step({dt})")

    def ruhe(n=3):
        steps(3)
        for _ in range(n):
            E("new Promise(r => requestAnimationFrame(() => r()))")
        time.sleep(0.1)

    def mittag():
        E("if (!DN.active) GAME.setMode('auto'); CLOCK.t = Math.floor(CLOCK.t / 1440) * 1440 + 15 * 60; CLOCK.setRate && CLOCK.setRate('stop'); DN.update(true)")
        lib.settle_light(pg)
    return E, J, steps, ruhe, mittag

with lib.browser() as b:
    errs, link, erst = [], '', None
    try:
        # ---------------- the one who made it
        ca = b.new_context(viewport={'width': W, 'height': H})
        ca.grant_permissions(['clipboard-read', 'clipboard-write'])
        pg = ca.new_page(); lib.preset(pg, 'schnell')
        pg.on('pageerror', lambda e: errs.append('PAGEERR ' + str(e)))
        rufe = []
        lib.boot(pg, port, '?modus=garten&gg=1&bauphase=0')
        E, J, steps, ruhe, mittag = werkzeuge(pg)
        steps(8); ruhe()
        r = json.loads(E("GGFERTIG.zeige('abendgarten').then(r => JSON.stringify({ ok: !!r && r.ok }))"))
        steps(12); ruhe()
        k = E("GBAU.state.entw.cur")
        E(f"GBAU.draftName('{k}', 'Abends am Feuer & <mehr>'); GG.waehle(null); 0"); ruhe()
        erst = J(f"{DRAFT}('{k}')")
        ck('a whole garden lies in a draft', r['ok'] and erst['n'] > 20 and erst['p'] > 0, json.dumps({q: erst[q] for q in ('name', 'n', 'p')}, ensure_ascii=False))
        pg.on('request', lambda q: rufe.append(q.url))
        pg.click(f'#ggtop [data-entw="{k}"]', timeout=60000); ruhe()
        lib.until(pg, "GGTEILEN.U.link", 30); ruhe()
        pop = J("(() => { const p = document.getElementById('ggpop'), b = p.querySelector('[data-akt=teilen]'), q = b.getBoundingClientRect(), r = p.getBoundingClientRect(); return { da: !p.hidden, text: p.textContent, aus: b.disabled, drin: q.right <= r.right && q.bottom <= r.bottom, unten: r.bottom }; })()")
        ck('the window of the drafts has „Teilen“ with one button and says that nothing is uploaded', pop['da'] and not pop['aus'] and pop['drin'] and pop['unten'] <= H and 'nichts wird hochgeladen' in pop['text'], json.dumps(pop, ensure_ascii=False)[:400])
        lib.page_shot(pg, OUT, 't1_teilen')
        pg.click('#ggpop [data-akt="teilen"]', timeout=60000); time.sleep(0.4); ruhe()
        link = E("navigator.clipboard.readText()")
        ck('the link is in the clipboard, short enough to send', link.startswith(f'http://localhost:{port}/index.html?modus=garten#entwurf=1.') and len(link) < 8000, f'{len(link)} letters: {link[:90]} …')
        ck('nothing was asked or sent for it', not [u for u in rufe if 'entwurf=' in u or len(u) > 1500], json.dumps(rufe[:4])[:300])
        # too large for a link: said, and the file is named (the bound lowered for the test)
        E("GGTEILREIN.MAXLINK = 900; GGTEILEN.U.text = ''; GG.neu(); 0"); ruhe()
        lib.until(pg, "GGTEILEN.U.war === 'lang'", 20); ruhe(5)
        zu = J("(() => { const p = document.getElementById('ggpop'), b = p.querySelector('[data-akt=teilen]'); return { aus: b.disabled, text: p.textContent }; })()")
        ck('too large for a link: the button rests, the file is named', zu['aus'] and 'zu groß' in zu['text'] and 'Diesen Entwurf sichern' in zu['text'], '')
        ca.close()

        # ---------------- somebody else, with a plan of his own
        cb = b.new_context(viewport={'width': W, 'height': H})
        p2 = cb.new_page(); lib.preset(p2, 'mittel')
        p2.on('pageerror', lambda e: errs.append('PAGEERR 2 ' + str(e)))
        netz = []
        p2.on('request', lambda q: netz.append(q.url))
        code = link.split('#', 1)[1]
        lib.boot(p2, port, '?modus=garten&gg=1&bauphase=0#' + code)
        E, J, steps, ruhe, mittag = werkzeuge(p2)
        ok = lib.until(p2, "window.GG && GG.on && GBAU.state.entw.cur !== 'A'", 90)
        steps(10); ruhe()
        cur = E("GBAU.state.entw.cur")
        dann = J(f"{DRAFT}('{cur}')")
        ck('the one who opens it lands in the garden, the draft lies beside his own', ok and dann['name'].startswith('Geteilt: Abends am Feuer') and E("GGDATEI.paket(['A']).entwuerfe[0].items.length") == 0, json.dumps([cur, dann['name'], dann['n'], dann['p']], ensure_ascii=False))
        ck('no markup in its name', '<' not in dann['name'] and '‹mehr›' in dann['name'], dann['name'])
        fehlt = [x for x in erst['d'] if x not in dann['d']]
        ck('every thing and every plant is where it was, with all its choices', not fehlt and dann['n'] == erst['n'] and sorted(dann['pf']) == sorted(erst['pf']), json.dumps([len(fehlt), fehlt[:1]], ensure_ascii=False)[:400])
        ck('the address is clean again; no server ever saw the draft', E("location.hash") == '' and 'modus=garten' in E("location.search") and not [u for u in netz if 'entwurf=' in u], E("location.href"))
        mittag(); steps(20); ruhe(6)
        ka = J("(() => { const e = document.getElementById('ggteil'), r = e.getBoundingClientRect(), b = document.getElementById('ggbib').getBoundingClientRect(); return { zu: e.hidden, t: e.textContent, html: e.innerHTML, l: r.left, r: r.right, o: r.top, u: r.bottom, bib: b.right }; })()")
        ck('a small card says what came and that his own drafts are as they were, beside the library and under the bar', not ka['zu'] and f"{erst['n']} Dinge" in ka['t'] and 'wie sie waren' in ka['t'] and '<mehr>' not in ka['html'] and ka['l'] >= ka['bib'] and ka['r'] <= W and ka['o'] >= 60 and ka['u'] < 230, json.dumps(ka, ensure_ascii=False)[:500])
        lib.page_shot(p2, OUT, 't2_geoeffnet')
        # closed with Esc; the card's other button goes in
        p2.keyboard.press('Escape'); ruhe()
        ck('Esc closes the card', E("document.getElementById('ggteil').hidden") and E("GG.on"), '')
        # a whole garden and „Dieses Wochenende“: fifty things, still quick, no chair among the buildings
        E("GGWOCHE.U.heute = '2027-05-05'"); lib.werkzeug(p2, 'wochenende'); ruhe()
        wo = J("(() => { const e = document.getElementById('ggwochenende'), D = GGWOCHE.D; return { ms: Math.round(GGWOCHE.U.ms), was: D.vor0.map(v => v.name), wahl: [...e.querySelectorAll('[data-wo-dazu] option')].map(o => o.textContent), satz: D.saetze, text: e.textContent }; })()")
        print('wochenende', json.dumps({k: wo[k] for k in ('ms', 'was', 'wahl', 'satz')}, ensure_ascii=False)[:1500], flush=True)
        ck('a whole garden in „Dieses Wochenende“: worked out quickly, one thing to begin with, the others to choose from', wo['ms'] < 6000 and len(wo['was']) == 1 and 2 < len(wo['wahl']) < 60 and not any(w in wo['text'] for w in ('undefined', 'NaN', '[object')), wo['ms'])
        lib.page_shot(p2, OUT, 't3_wochenende')
        p2.keyboard.press('Escape'); ruhe()
        # the same link once more
        E(f"location.hash = '{code}'");
        E("GGTEILEN.U.auf = ''; GG.entwurf.zeige('A'); 0"); steps(4)
        E("GGTEILEN.oeffne('#" + code + "').then(k => { window.NOCH = k; }); 0")
        lib.until(p2, "window.NOCH", 30); ruhe()
        ck('the same link once more: no second copy, he is led to the one he has', E("window.NOCH") == cur and E("GBAU.ALLE.filter(k => GBAU.draftUsed(k) && (GBAU.draftName(k) || '').startsWith('Geteilt')).length") == 1 and 'hast du schon' in E("document.getElementById('toast').textContent"), E("document.getElementById('toast').textContent"))
        # cut off on its way
        vor = J("GBAU.ALLE.filter(k => GBAU.draftUsed(k))")
        E("GGTEILEN.oeffne('#" + code[:len(code) // 2] + "').then(k => { window.HALB = [k]; }); 0")
        lib.until(p2, "window.HALB", 30); ruhe()
        ck('a cut link: said, nothing changed', E("window.HALB[0]") is None and J("GBAU.ALLE.filter(k => GBAU.draftUsed(k))") == vor and 'kein lesbarer Entwurf' in E("document.getElementById('toast').textContent"), E("document.getElementById('toast').textContent"))
        cb.close()
    except Exception as ex:
        import traceback
        traceback.print_exc()
        ck('ran to the end', False, repr(ex)[:500])
    ck.errors(errs)
ck.done()
