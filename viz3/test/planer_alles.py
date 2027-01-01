# „Was alles geht“ (…/planer/alles.html, viz3/src/grund/pruefer/alles_*.js), walked with the mouse from the first page to „Fertig“: the page lists everything, a click opens a garden to
# try things in at the right place, „Weiter“ leads through all that opens there. At every stop the thing named is open and nothing else, the words in „…“ stand on the screen, „Weiter“ can
# be clicked; afterwards the page knows what one has seen.
#   bash viz3/planer/bauen.sh viz3/dist/planer && python3 viz3/test/run.py --serve planer_alles
import sys, os, json, re
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import lib
port = sys.argv[1]
OUT = lib.out('planer_alles'); ck = lib.Checks('planer_alles'); errs = []
FACH = "document.querySelector('#ggbib [role=tab][aria-selected=true]')?.innerText.trim() === '%s'"
RING = "(() => { const r = document.querySelector('.ga-ring'), z = document.querySelector('%s'); if (!r || !z) return false; const a = r.getBoundingClientRect(), b = z.getBoundingClientRect(); return a.left < b.left && a.right > b.right && b.top >= 0 && b.bottom <= innerHeight; })()"
OBEN = "(() => { const h = [...document.querySelectorAll('#ggbib .gg-gr, #ggbib h3, #ggbib h4, #ggbib summary, #ggbib button')].find(e => e.innerText.trim().toUpperCase().startsWith('%s')); if (!h) return false; const y = h.getBoundingClientRect().top; return y > 100 && y < 330; })()"
AN = "GG.werkzeugAn('%s')"
# what is true at each stop
DA = {
    'haus': "GG.sel && GG.sel.art === 'heute' && document.querySelectorAll('#ggeig [data-hw=wandfarbe]').length > 5 && !GGANSICHT.fliegt", 'heute': FACH % 'Heute', 'gaerten': FACH % 'Gärten', 'wuensche': "!!document.querySelector('.entw') && document.querySelector('.entw').getClientRects().length > 0", 'ideen': "IDEEN.an && !!document.querySelector('#gpideen .gp-id-wege li')", 'bildsuche': "IDEEN.an && !!document.querySelector('#gpideen [data-id=quelle][data-w=suche]')", 'nachbauen': "IDEEN.an && !!document.querySelector('#gpideen .gp-id-wege li')", 'ecken': FACH % 'Ecken',
    'wege': FACH % 'Wege' + ' && ' + OBEN % 'WEGE UND PLÄTZE', 'stufen': FACH % 'Wege' + ' && ' + OBEN % 'WEGE UND PLÄTZE', 'boden': FACH % 'Wege' + ' && ' + OBEN % 'BODEN FORMEN', 'hangbach': FACH % 'Wege' + ' && ' + OBEN % 'TEICH UND BACH', 'bauten': FACH % 'Bauten', 'pflanzen': FACH % 'Pflanzen', 'moebel': FACH % 'Dinge',
    'familie': FACH % 'Dinge' + ' && ' + OBEN % 'SPIEL UND SPASS', 'kindersicher': "document.querySelector('#ggbib input').value === 'ungiftig' && document.querySelectorAll('#ggbib .gg-card').length > 3",
    'suchen': "document.querySelector('#ggbib input').value.length > 3 && document.querySelectorAll('#ggbib .gg-card').length > 0",
    'abend': "document.querySelector('#ggzeit').getClientRects().length > 0", 'geniessen': RING % '#ggtop [data-bereich=geniessen]', 'umstellen': "GAME.P.mode === 'walk' && GGZUFUSS.S.an", 'gaeste': AN % 'gaeste', 'zeitraffer': AN % 'jahre', 'vergleichen': AN % 'vorher', 'foto': AN % 'foto',
    'messen': AN % 'messen', 'hoehenlinien': AN % 'hoehenlinien', 'sonne': AN % 'sonne', 'hinweise': "GG.fenster === 'hinweise'",
    'kosten': "GG.fenster === 'listen' && " + RING % '#ggpop [data-akt=holz]', 'drucken': "GG.fenster === 'listen' && " + RING % '#ggpop [data-akt=gartenplan]', 'grundblatt': "GG.fenster === 'listen' && " + RING % '#ggpop [data-akt=gartenplan]', 'abstecken': "GG.fenster === 'listen' && " + RING % '#ggpop [data-akt=gartenplan]', 'gartenjahr': AN % 'gartenjahr', 'bauen': AN % 'projekte',
    'entwuerfe': "GG.fenster === 'entwplus'", 'teilen': "!!document.querySelector('dialog[open]')", 'tempo': "HUD.open && " + RING % '#perfbtn', 'einfach': "HUD.open && " + RING % '#einfachbtn',
}
ALLE = len(DA) + 7 # (seven begin on the map or on the shelf, in a garden of one’s own)
# words of buttons that come only after the click the sentence asks for
SPAETER = {'gaerten': ['Warum so?'], 'gaeste': ['Gleich auswerten'], 'wuensche': ['In den Garten legen'], 'ideen': ['In meinen Garten'], 'bildsuche': ['In meinen Garten'], 'nachbauen': ['Mit meiner KI nachbauen'], 'tempo': ['Ergebnis kopieren'], 'kindersicher': ['ungiftig', 'giftig'], 'abstecken': ['Abstecken'], 'grundblatt': ['Das Grundstück']} # (these two stand in the field itself)
STAND = """() => { const b = document.querySelector('#gpalles .ga-weiter'), r = b.getBoundingClientRect(), o = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2), t = document.querySelector('#gpalles p').innerText;
  const sicht = e => e.getClientRects().length && getComputedStyle(e).visibility !== 'hidden';
  const text = [...document.querySelectorAll('body *')].filter(e => !e.closest('#gpalles,script,style') && sicht(e) && !e.children.length).map(e => e.textContent).join('\\n') + [...document.querySelectorAll('button,a,summary,h4')].filter(e => !e.closest('#gpalles') && sicht(e)).map(e => e.innerText).join('\\n');
  return { x: r.x + r.width / 2, y: r.y + r.height / 2, frei: o === b, wort: b.innerText, satz: t, fehlt: [...t.matchAll(/„([^“]+)“/g)].map(m => m[1]).filter(w => !text.toUpperCase().includes(w.toUpperCase())),
    offen: [HUD.open && 'menu', ...GGFENSTER.offen().map(w => w.id), ...[...document.querySelectorAll('dialog[open]')].map(() => 'dialog'), document.querySelector('.entw') && 'entw'].filter(Boolean),
    unten: Math.round(innerHeight - document.querySelector('#gpalles').getBoundingClientRect().bottom), wo: new URLSearchParams(location.search).get('zeig'), entwuerfe: GBAU.ALLE.filter(k => GBAU.draftUsed(k)).length, dinge: GBAU.state.items.length }; }"""
with lib.browser() as b:
    ctx = b.new_context(viewport={'width': 1280, 'height': 631}); lib.preset(ctx) # (the smallest pictures: a machine without a graphics card draws them itself)
    ctx.add_init_script("Object.defineProperty(navigator, 'webdriver', { get: () => false })")
    ctx.route('**/*', lambda r: r.continue_() if 'localhost' in r.request.url or r.request.url.startswith(('data:', 'blob:')) else r.abort())
    pg = ctx.new_page(); pg.on('pageerror', lambda e: errs.append('PAGEERR ' + str(e))); E = pg.evaluate
    pg.on('console', lambda m: errs.append('CONSOLE ' + m.text[:300]) if m.type == 'error' and not re.search('ERR_FAILED|Content Security Policy', m.text) else None)
    pg.goto(f'http://localhost:{port}/planer/', wait_until='load'); pg.get_by_role('link', name='Was alles geht').click(); pg.wait_for_url('**/planer/alles.html'); pg.wait_for_selector('.ga-gruppe a'); ck('one click from the first page leads here', True)
    Z = E("""() => ({ n: document.querySelectorAll('.ga-gruppe a').length, breit: document.documentElement.scrollWidth, haken: document.querySelectorAll('.ga-gruppe a [class*=da], .ga-gruppe a.da').length,
      leer: [...document.querySelectorAll('.ga-gruppe a')].filter(a => a.innerText.trim().split('\\n').length < 2 || !a.querySelector('.ga-bild svg *')).length, neu: document.querySelector('.ga-gruppe a').getAttribute('href') })""")
    ck('the page lists everything, each with its picture and what one gets; the first one is the way to one’s own plot', Z['n'] == ALLE and not Z['leer'] and Z['breit'] <= 1280 and Z['neu'].startswith('neu.html'), json.dumps(Z))
    fremd = E("/Ratscher|Falko/.test(document.body.innerText)"); p2 = ctx.new_page(); p2.goto(f'http://localhost:{port}/planer/alles.html', wait_until='load'); p2.evaluate("localStorage.setItem('gp-von', 'ratscher')"); p2.reload(wait_until='load')  # (grund/ablage/zurueck.js)
    p2.wait_for_selector('.ga-gruppe a'); R = p2.evaluate("(() => { const a = document.querySelector('.ga-gruppe a[data-id=ratscher]'); localStorage.removeItem('gp-von'); return [document.querySelectorAll('.ga-gruppe a').length, a && a.getAttribute('href')]; })()"); p2.close()
    ck('the garden at the main address is named only to whoever came from there', not fremd and R == [ALLE + 1, './'], json.dumps([fremd, R]))
    pg.screenshot(path=os.path.join(OUT, 'seite.png'), full_page=True)
    IDS = list(DA); pg.click(f'[data-id={IDS[0]}]'); pg.wait_for_url('**/garten.html*', timeout=60000)
    for i, id in enumerate(IDS):
        pg.wait_for_function(f"window.ALLES3D && ALLES3D.stand.id === '{id}' && ALLES3D.stand.offen", timeout=180000)
        # (from here on nothing is drawn any more: this is about what opens, and a machine without a graphics card spends a second on every picture)
        if i == 0: lib.page_shot(pg, OUT, 'garten'); E("(() => { const g = GAME.R.getContext(); for (const k of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced']) g[k] = () => {}; })()")
        # (the contour lines, say, fly to the view from above first: on a slow machine that takes its time)
        try: pg.wait_for_function(DA[id], timeout=180000); da = True
        except Exception: da = False
        S = E(STAND); viel = [w for w in S['fehlt'] if w not in SPAETER.get(id, [])]
        ck(f'{id}: open, alone, said in words that stand on the screen', da and len(S['offen']) <= 1 and not viel and S['unten'] == 0 and S['wo'] == id, json.dumps({k: S[k] for k in ('offen', 'fehlt', 'satz', 'unten', 'wo', 'dinge')}, ensure_ascii=False))
        if not da or viel or id in ('boden', 'kosten'): lib.page_shot(pg, OUT, id)
        if id == 'teilen': pg.keyboard.press('Escape'); pg.wait_for_timeout(300); S = E(STAND) # (the window for sharing keeps everything else from the mouse, as such windows do)
        if not S['frei']: ck(f'„Weiter“ can be clicked at {id}', False, json.dumps(S, ensure_ascii=False))
        if id == IDS[-1]: ck('the last one says so', S['wort'] == 'Fertig', S['wort'])
        pg.mouse.click(S['x'], S['y'])
    ck('one empty draft to set things in and one planned garden were enough', S['entwuerfe'] <= 2 and S['dinge'] >= 15, json.dumps([S['entwuerfe'], S['dinge']]))
    pg.wait_for_url('**/alles.html*', timeout=60000); pg.wait_for_selector('.ga-gruppe a'); Z = E("[document.body.innerText.match(/\\d+ von \\d+ angesehen/)?.[0], JSON.parse(localStorage.getItem('gp-alles')).gesehen.length]")
    ck('„Fertig“ leads back to the list, which knows what one has seen', Z == [f'{len(IDS)} von {ALLE} angesehen', len(IDS)], json.dumps(Z))
ck.errors(errs)
ck.done()
