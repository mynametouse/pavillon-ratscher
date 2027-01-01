# the general garden planner: „Meine Gärten“ in a real browser (src/grund/ablage/, …/planer/probe/teilen.html): the browser's own database, the list with its plans, renaming,
# copying, the bin, earlier states, files and links out and in, the program's room per garden, a full store and a window that keeps nothing. Nothing of Falko's garden is touched
# (window.GP_WACHE stays empty).
#   bash viz3/planer/bauen.sh viz3/dist/planer && python3 viz3/test/run.py --serve planer_teilen          LANGSAM=6 …: as on a computer six times as slow
import sys, os, json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import lib
port = sys.argv[1]
OUT = lib.out('planer_teilen'); ck = lib.Checks('planer_teilen'); errs = []; fehlt = []
URL = f'http://localhost:{port}/planer/probe/teilen.html'

def seite(b, init=None, **kw):
    cx = b.new_context(**{'viewport': {'width': 1280, 'height': 631}, 'accept_downloads': True, **kw})
    pg = cx.new_page(); pg.set_default_timeout(8000)
    pg.on('pageerror', lambda e: errs.append('PAGEERR ' + str(e))); pg.on('console', lambda m: errs.append('CONSOLE ' + m.text) if m.type == 'error' else None)
    pg.on('response', lambda r: fehlt.append(f'{r.status} {r.url}') if r.status >= 400 and 'favicon' not in r.url else None)
    if init: pg.add_init_script(init)
    if os.environ.get('LANGSAM'): cx.new_cdp_session(pg).send('Emulation.setCPUThrottlingRate', {'rate': float(os.environ['LANGSAM'])})
    return pg

def auf(pg, url=URL):
    # (measured is the page as one reads it: with its own typefaces, a slow machine shows it for a moment with those of the system)
    pg.goto(url, wait_until='load'); pg.wait_for_function('window.PROBE_FERTIG', timeout=15000); pg.evaluate('(document.body.offsetHeight, document.fonts.ready.then(() => 1))')

def sagt(pg, wort):
    # (the line at the bottom may still be the one before)
    try: pg.wait_for_function("w => [...document.querySelectorAll('.gp-meldung')].some(e => e.textContent.includes(w))", arg=wort); return True
    except Exception: return False
namen = lambda pg: pg.eval_on_selector_all('.gp-blatt .gp-name', 'L => L.map(e => e.textContent)')
def menue(pg, name, tu):
    pg.locator('.gp-blatt', has=pg.locator('.gp-name', has_text=name)).first.locator('.gp-mehr').click()
    pg.click(f'.gp-menue [data-tu={tu}]')

with lib.browser() as b:
    pg = seite(b); auf(pg)
    # ---------------- the first visit ----------------
    ck('the first visit: no garden yet, a way to a new one, four examples in one row with their pictures',
       pg.locator('.gp-blatt').count() == 0 and pg.locator('.gp-neu').is_visible() and pg.locator('.gp-beispiel img').count() == 4 and pg.evaluate("new Set([...document.querySelectorAll('.gp-beispiel')].map(e => Math.round(e.getBoundingClientRect().top))).size") == 1)
    ck('the plans are drawn', pg.evaluate("[...document.querySelectorAll('.gp-beispiel img')].every(i => i.complete && i.naturalWidth > 100)"))
    ck('nothing to roll at 1280 × 631', pg.evaluate("document.documentElement.scrollWidth <= innerWidth && document.documentElement.scrollHeight <= innerHeight + 1"),
       pg.evaluate("[document.documentElement.scrollWidth, document.documentElement.scrollHeight]"))
    pg.screenshot(path=os.path.join(OUT, '1-erster-besuch.png'))
    pg.click('.gp-neu'); ck('„Neuer Garten“ calls neu()', pg.evaluate('PROBE.neu') == 1)
    # ---------------- an example opened, planned in, kept ----------------
    for n in ('hang', 'eben', 'l-form'):
        pg.click(f'.gp-beispiel[data-b={n}] .gp-auf'); pg.wait_for_function(f"PROBE.offen && PROBE.offen.name && PROBE.b === undefined")
        pg.evaluate('PROBE.gespeichert')
    pg.wait_for_function("document.querySelectorAll('.gp-blatt').length === 3")
    ck('an example opened is a garden of one’s own', pg.evaluate("PROBE.offen.id.startsWith('g-')") and namen(pg)[0] == 'Garten um die Ecke', json.dumps(namen(pg)))
    auf(pg)
    ck('they are still there after loading the page again', sorted(namen(pg)) == ['Garten am Hang', 'Garten auf ebenem Land', 'Garten um die Ecke'], json.dumps(namen(pg)))
    ck('with three gardens still nothing to roll', pg.evaluate("document.documentElement.scrollWidth <= innerWidth && document.documentElement.scrollHeight <= innerHeight + 1"),
       pg.evaluate("[document.documentElement.scrollWidth, document.documentElement.scrollHeight]"))
    pg.screenshot(path=os.path.join(OUT, '2-meine-gaerten.png'))
    pg.locator('.gp-blatt', has_text='Garten am Hang').locator('.gp-auf').click(); pg.wait_for_function("PROBE.offen && PROBE.offen.name === 'Garten am Hang'")
    ck('a click opens the garden as it was kept', pg.evaluate("PROBE.offen.bestand.length > 8 && PROBE.offen.gelaende.z.length === 7252"))
    # ---------------- a name, a copy ----------------
    menue(pg, 'Garten am Hang', 'nenne'); pg.keyboard.type('Omas Garten <b>'); pg.keyboard.press('Enter')
    pg.wait_for_function("[...document.querySelectorAll('.gp-name')].some(e => e.textContent === 'Omas Garten <b>')")
    ck('renamed; what looks like markup is only text', 'Omas Garten <b>' in namen(pg) and pg.locator('.gp-name b').count() == 0, json.dumps(namen(pg)))
    menue(pg, 'Omas Garten', 'nenne'); pg.keyboard.type('verworfen'); pg.keyboard.press('Escape')
    ck('Escape leaves the name', 'Omas Garten <b>' in namen(pg) and 'verworfen' not in ' '.join(namen(pg)), json.dumps(namen(pg)))
    menue(pg, 'Omas Garten', 'kopiere'); pg.wait_for_function("document.querySelectorAll('.gp-blatt').length === 4")
    ck('a copy beside it', 'Omas Garten <b> (Kopie)' in namen(pg), json.dumps(namen(pg)))
    pg.locator('.gp-blatt').first.locator('.gp-mehr').click(); pg.screenshot(path=os.path.join(OUT, '3-menue.png'))
    ck('the menu can be used from the keyboard', pg.evaluate("document.activeElement.closest('.gp-menue') !== null"))
    pg.keyboard.press('Escape'); ck('Escape closes it', pg.locator('.gp-menue').count() == 0 and pg.evaluate("document.activeElement.classList.contains('gp-mehr')"))
    # ---------------- the bin ----------------
    menue(pg, '(Kopie)', 'weg'); pg.wait_for_function("document.querySelectorAll('.gp-blatt').length === 3")
    ck('thrown away, and it is said', sagt(pg, 'gelöscht'), pg.inner_text('.gp-meldung'))
    pg.screenshot(path=os.path.join(OUT, '4-geloescht.png'))
    pg.click('.gp-meldung button'); pg.wait_for_function("document.querySelectorAll('.gp-blatt').length === 4")
    ck('taken back with one click', 'Omas Garten <b> (Kopie)' in namen(pg))
    menue(pg, '(Kopie)', 'weg'); pg.wait_for_function("document.querySelectorAll('.gp-blatt').length === 3"); auf(pg)
    pg.click('[data-tu=korb]'); ck('later it still lies in the bin', '(Kopie)' in pg.inner_text('dialog[open]'), pg.inner_text('dialog[open]'))
    pg.click('dialog[open] [data-hole]'); pg.wait_for_function("document.querySelectorAll('.gp-blatt').length === 4")
    ck('… and comes back from there', pg.locator('[data-tu=korb]').count() == 0 and pg.locator('dialog[open]').count() == 0)
    # ---------------- as a file, and in again ----------------
    menue(pg, 'Garten um die Ecke', 'teile'); pg.wait_for_selector('dialog[open]')
    with pg.expect_download() as d: pg.click('dialog[open] [data-tu=datei]')
    f = os.path.join(OUT, d.value.suggested_filename); d.value.save_as(f); j = json.load(open(f, encoding='utf8'))
    ck('a file with a name one recognises', os.path.basename(f) == 'Garten-um-die-Ecke.garten.json' and j['name'] == 'Garten um die Ecke' and len(j['bestand']) > 5, os.path.basename(f))
    pg.keyboard.press('Escape')
    pg.set_input_files('.gp-gaerten input[type=file]', f)
    ck('the very same garden is not taken in twice', sagt(pg, 'hast du schon') and pg.locator('.gp-blatt').count() == 4, pg.inner_text('.gp-meldung'))
    pg.evaluate("async () => { const k = (await PROBE.ABLAGE.liste()).find(k => k.name === 'Garten um die Ecke'); const p = await PROBE.ABLAGE.lies(k.id); p.bestand.pop(); await PROBE.ABLAGE.schreib(p); }")
    pg.set_input_files('.gp-gaerten input[type=file]', f); pg.wait_for_function("document.querySelectorAll('.gp-blatt').length === 5"); pg.wait_for_timeout(200)
    ck('planned in since: the file brings the earlier one back beside it', namen(pg).count('Garten um die Ecke') == 2, json.dumps(namen(pg)))
    pg.locator('.gp-blatt').first.locator('.gp-mehr').click(); pg.click('.gp-menue [data-tu=weg]'); pg.wait_for_function("document.querySelectorAll('.gp-blatt').length === 4")
    j['name'] = 'Von <img src=x onerror=window.BOESE=1> Freunden'; json.dump(j, open(f, 'w', encoding='utf8'))
    pg.set_input_files('.gp-gaerten input[type=file]', f); pg.wait_for_function("document.querySelectorAll('.gp-blatt').length === 5")
    pg.wait_for_timeout(200)
    ck('a garden from somebody else comes in beside the others, its words are only words', pg.evaluate('window.BOESE') is None and any('Freunden' in n for n in namen(pg)), json.dumps(namen(pg)))
    open(f, 'w').write('kein garten'); pg.set_input_files('.gp-gaerten input[type=file]', f)
    pg.wait_for_function("/keine Garten-Datei/.test(document.querySelector('.gp-meldung').textContent)")
    ck('what is no garden is said', pg.locator('.gp-blatt').count() == 5)
    with pg.expect_download() as d: pg.click('[data-tu=alle]')
    d.value.save_as(f); j = json.load(open(f, encoding='utf8')); ck('all gardens in one file', len(j['gaerten']) == 5 and d.value.suggested_filename.startswith('Meine-Gaerten-'), d.value.suggested_filename)
    ck('nothing of the other garden was touched', pg.evaluate('GP_WACHE.verstoesse.length') == 0, json.dumps(pg.evaluate('GP_WACHE.verstoesse')))
    # ---------------- many gardens: the page rolls, never sideways ----------------
    ck('five gardens: nothing to roll sideways', pg.evaluate("document.documentElement.scrollWidth <= innerWidth"))
    pg.context.close()

    # ---------------- as a link: from one browser … ----------------
    pg = seite(b, permissions=['clipboard-read', 'clipboard-write']); auf(pg)
    pg.click('.gp-beispiel[data-b=hang] .gp-auf'); pg.wait_for_function("document.querySelectorAll('.gp-blatt').length === 1")
    pg.click('.gp-beispiel[data-b=hang] .gp-auf'); pg.wait_for_timeout(300)
    ck('an example opened twice, unchanged: still one garden', pg.locator('.gp-blatt').count() == 1)
    menue(pg, 'Garten am Hang', 'teile'); pg.wait_for_selector('dialog[open] [data-tu=link]:not([disabled])'); pg.wait_for_timeout(300); pg.screenshot(path=os.path.join(OUT, '5-teilen.png'))
    pg.click('dialog[open] [data-tu=link]'); sagt(pg, 'kopiert'); link = pg.evaluate('navigator.clipboard.readText()')
    ck('one click, and the link is copied', link.startswith(URL + '#garten=1.') and len(link) < 3200 and 'kopiert' in pg.inner_text('.gp-meldung') and pg.locator('dialog[open]').count() == 0, f'{len(link)} {link[:80]}') # (2 900 letters since the neighbours of the examples have trees, 28.12.2026)
    hash_auf = lambda l: (pg.evaluate("h => { location.hash = h; }", l[l.index('#'):]), pg.wait_for_selector('dialog.gp-gast[open]'))
    hash_auf(link); ck('one’s own link, opened to see what it does: one has this garden', 'Du hast ihn schon' in pg.inner_text('dialog[open]'), pg.inner_text('dialog[open]'))
    pg.click('dialog[open] [data-tu=nimm]'); pg.wait_for_timeout(200); ck('… and gets it', pg.locator('.gp-blatt').count() == 1 and pg.evaluate("PROBE.offen.name") == 'Garten am Hang')
    pg.evaluate("PROBE.ABLAGE.schreib(PROBE.MUSTER.garten())"); pg.wait_for_function("document.querySelectorAll('.gp-blatt').length === 2")
    t = pg.evaluate("(() => { const t = performance.now(), r = PROBE.TEILEN.alsLink(PROBE.MUSTER.garten()); return [r.laenge, r.passt, Math.round(performance.now() - t)]; })()")
    ck('a garden with ninety houses around it and a big plan fits, within a moment', t[1] and t[0] < 7500 and t[2] < 4000, json.dumps(t))
    menue(pg, 'Garten mit allem', 'teile'); pg.wait_for_selector('dialog[open] [data-tu=link]:not([disabled])'); pg.wait_for_timeout(300); pg.screenshot(path=os.path.join(OUT, '5b-teilen-lang.png'))
    ck('a long link: said where it does not go', 'Zeichen lang' in pg.inner_text('dialog[open]'), pg.inner_text('dialog[open]'))
    pg.evaluate("void (navigator.clipboard.writeText = async () => { throw new DOMException('nein', 'NotAllowedError'); })"); pg.click('dialog[open] [data-tu=link]'); pg.wait_for_selector('dialog[open] input')
    ck('a browser that does not let the page copy: the link stands there, marked', pg.evaluate("(e => e.value.includes('#garten=1.') && e.selectionEnd === e.value.length && document.activeElement === e)(document.querySelector('dialog[open] input'))"))
    pg.context.close()
    # ---------------- … to another one, where nobody has a garden yet ----------------
    pg = seite(b); geholt = []; pg.on('request', lambda r: geholt.append(r.url)); auf(pg, link); pg.wait_for_selector('dialog.gp-gast[open]'); pg.wait_for_timeout(300); pg.screenshot(path=os.path.join(OUT, '8-bekommen.png'))
    ck('a garden that came by a link is shown before anything is kept', 'Garten am Hang' in pg.inner_text('dialog[open]') and pg.locator('.gp-blatt').count() == 0 and pg.evaluate("(i => i.complete && i.naturalWidth > 100)(document.querySelector('dialog[open] img'))"), pg.inner_text('dialog[open]'))
    ck('nothing of it was asked of a server', not [u for u in geholt if 'garten=1' in u], json.dumps([u[:120] for u in geholt if 'garten' in u][:5]))
    ck('one can say yes with the keyboard', pg.evaluate("document.activeElement.dataset.tu") == 'nimm'); pg.keyboard.press('Enter')
    pg.wait_for_function("PROBE.offen && document.querySelectorAll('.gp-blatt').length === 1")
    ck('opened: it lies beside one’s own, and the address is short again', pg.evaluate("PROBE.offen.name === 'Garten am Hang' && PROBE.offen.bestand.length > 8 && PROBE.offen.gelaende.z.length === 7252 && location.hash === ''"), pg.evaluate('location.href')[:120])
    pg.evaluate("(PROBE.offen.name = 'Unser Hang', PROBE.schreib())"); pg.wait_for_function("document.querySelector('.gp-blatt .gp-name').textContent === 'Unser Hang'")
    hash_auf(link); pg.wait_for_timeout(300); pg.screenshot(path=os.path.join(OUT, '8b-schon-da.png'))
    ck('the same link once more: one has it already, under its new name', 'schon als „Unser Hang“' in pg.inner_text('dialog[open]'), pg.inner_text('dialog[open]'))
    pg.click('dialog[open] [data-tu=nimm]'); pg.wait_for_function("PROBE.offen.name === 'Unser Hang'"); ck('… and gets one’s own, as one left it', pg.locator('.gp-blatt').count() == 1)
    hash_auf(link); pg.click('dialog[open] [data-tu=link]'); pg.wait_for_function("document.querySelectorAll('.gp-blatt').length === 2")
    ck('… or once more as it was sent, beside it', sorted(namen(pg)) == ['Garten am Hang', 'Unser Hang'], json.dumps(namen(pg)))
    zwei = pg.evaluate("(PROBE.offen.name = 'Von nebenan', PROBE.TEILEN.alsLink(PROBE.offen).link)"); hash_auf(zwei)
    pg.evaluate("L => { location.hash = L[0]; location.hash = L[1]; }", [link[link.index('#'):], zwei[zwei.index('#'):]]); pg.wait_for_timeout(400)
    ck('several links one after the other: one window, the last one’s', pg.locator('dialog[open]').count() == 1 and 'Von nebenan' in pg.inner_text('dialog[open]'), pg.locator('dialog[open]').count())
    pg.click('dialog[open] [data-tu=nicht]'); pg.wait_for_timeout(100)
    ck('„Nicht jetzt“ keeps nothing', pg.locator('.gp-blatt').count() == 2 and pg.locator('dialog[open]').count() == 0 and pg.evaluate("location.hash") == '')
    auf(pg, link[:-40]); pg.wait_for_selector('dialog.gp-gast[open]'); pg.wait_for_timeout(300); pg.screenshot(path=os.path.join(OUT, '9-kaputt.png'))
    ck('a link cut off on its way: said, and what helps', 'nicht vollständig' in pg.inner_text('dialog[open]'), pg.inner_text('dialog[open]')); pg.keyboard.press('Escape')
    # ---------------- „teilen“ over a page that has a look of its own (the garden in 3D) ----------------
    pg.evaluate("document.querySelector('section.gp-gaerten').remove(); window.TASTEN = []; addEventListener('keydown', e => TASTEN.push(e.key)); PROBE.TEILFENSTER.zeig(PROBE.offen)")
    pg.wait_for_selector('dialog[open] [data-tu=link]:not([disabled])')
    ck('the window with link and file opens over any page', pg.locator('dialog[open] .gp-knopf').count() == 2 and pg.evaluate("document.querySelector('dialog[open]').getBoundingClientRect().width") == 520 and pg.locator('dialog[open]').is_visible())
    pg.keyboard.press('Tab'); ck('the page below does not hear the keys', pg.evaluate('TASTEN.length') == 0, pg.evaluate('TASTEN'))
    with pg.expect_download() as d: pg.click('dialog[open] [data-tu=datei]')
    ck('… and says what it has done', d.value.suggested_filename == 'Von-nebenan.garten.json' and sagt(pg, 'Von-nebenan.garten.json') and pg.locator('dialog[open]').count() == 0, d.value.suggested_filename)
    ck('nothing of the other garden was touched by it', pg.evaluate('GP_WACHE.verstoesse.length') == 0)
    pg.context.close()

    # ---------------- earlier states: the clock runs on ----------------
    pg = seite(b); pg.clock.install(time='2026-12-20T10:00:00'); auf(pg)
    pg.click('.gp-beispiel[data-b=eben] .gp-auf'); pg.wait_for_function('PROBE.offen'); pg.evaluate('PROBE.gespeichert')
    for i in range(3):
        pg.clock.fast_forward('26:00:00')
        pg.evaluate("i => { PROBE.offen.bestand.pop(); PROBE.offen.name = 'Tag ' + (i + 2); return PROBE.schreib(); }", i)
    pg.wait_for_function("document.querySelector('.gp-blatt .gp-name') && document.querySelector('.gp-blatt .gp-name').textContent === 'Tag 4'")
    menue(pg, 'Tag 4', 'staende'); pg.wait_for_selector('dialog[open] [data-stand]')
    ck('the states of the days before', pg.locator('dialog[open] [data-stand]').count() == 3 and 'gestern' in pg.inner_text('dialog[open]'), pg.inner_text('dialog[open]')[:300])
    pg.clock.run_for(400); pg.screenshot(path=os.path.join(OUT, '6-staende.png'))
    pg.locator('dialog[open] [data-stand]').last.click(); pg.wait_for_function("document.querySelector('.gp-blatt .gp-name').textContent === 'Garten auf ebenem Land'")
    ck('one of them is back', True)
    menue(pg, 'Garten auf ebenem Land', 'staende'); pg.wait_for_selector('dialog[open] [data-stand]')
    ck('… and what was there is among them now', 'Tag 4' in pg.inner_text('dialog[open]'), pg.inner_text('dialog[open]')[:300])
    pg.context.close()

    # ---------------- the program's own store, garden by garden (raum.js), with three windows ----------------
    pg = seite(b); auf(pg)
    ids = pg.evaluate('''async () => { const L = [];
      for (const n of ['eben', 'hang']) { const p = await (await fetch('../beispiele/' + n + '.json')).json(); p.entwurf = { v: 1, stand: Date.now(), lager: { 'gbau-v1': '{"n": "' + n + '"}', view: '3' } }; await PROBE.ABLAGE.schreib(p); L.push(p.id); }
      return L; }''')
    betritt = "async id => { const r = PROBE.RAUM.vor(await PROBE.ABLAGE.lies(id)); await new Promise(ja => setTimeout(ja, 100)); return r; }"
    zwei = pg.context.new_page(); auf(zwei); r2 = zwei.evaluate(betritt, ids[1])
    drei = pg.context.new_page(); auf(drei); r3 = drei.evaluate(betritt, ids[0])
    lager = lambda i: pg.evaluate("v => Object.fromEntries(Object.keys(localStorage).filter(k => k.startsWith(v)).map(k => [k.slice(v.length), localStorage.getItem(k)]))", f'gp-{ids[i]}-')
    ck('the plan of each garden lies in its own room before the program starts', r2['neu'] and r3['neu'] and lager(0) == {'gbau-v1': '{"n": "eben"}', 'view': '3'} and lager(1)['gbau-v1'] == '{"n": "hang"}', json.dumps([lager(0), lager(1)]))
    ck('… and is read back word for word', drei.evaluate("async id => JSON.stringify(PROBE.RAUM.nach(id)) === JSON.stringify((await PROBE.ABLAGE.lies(id)).entwurf)", ids[0]))
    drei.evaluate("id => localStorage.setItem('gp-' + id + '-gbau-v1', '\"zuletzt\"')", ids[0]); drei.close(); pg.wait_for_timeout(200)
    zeig = pg.context.new_page(); auf(zeig); ck('left in a hurry: „Meine Gärten“ brings home what was planned last', zeig.evaluate("async id => (await PROBE.ABLAGE.lies(id)).entwurf.lager['gbau-v1']", ids[0]) == '"zuletzt"'); zeig.close()
    n = pg.evaluate("PROBE.RAUM.mach({ jetzt: () => Date.now() + 2 * 60e3 }).raeum('')")
    ck('making room: the closed garden goes, first kept as it was left; the one open in another window stays',
       n == 1 and lager(0) == {} and len(lager(1)) == 2 and pg.evaluate("async id => (await PROBE.ABLAGE.lies(id)).entwurf.lager['gbau-v1']", ids[0]) == '"zuletzt"', json.dumps([n, lager(0), lager(1)]))
    ck('no name of the other garden in the store', pg.evaluate("Object.keys(localStorage).every(k => k.startsWith('gp-')) && !GP_WACHE.verstoesse.length"), pg.evaluate("Object.keys(localStorage)"))
    pg.context.close()

    # ---------------- the store is full ----------------
    pg = seite(b, "window.VOLL = false; { const alt = IDBObjectStore.prototype.put; IDBObjectStore.prototype.put = function () { if (window.VOLL) throw new DOMException('voll', 'QuotaExceededError'); return alt.apply(this, arguments); }; }")
    auf(pg); pg.evaluate('VOLL = true'); pg.click('.gp-beispiel[data-b=eben] .gp-auf'); pg.wait_for_selector('.gp-hinweis')
    ck('a full store: said, with a way out, and the garden is there for this visit', 'voll' in pg.inner_text('.gp-hinweis') and pg.locator('.gp-blatt').count() == 1 and pg.locator('.gp-hinweis button').is_visible(), pg.inner_text('.gp-hinweis'))
    pg.screenshot(path=os.path.join(OUT, '7-voll.png'))
    pg.evaluate("VOLL = false"); pg.evaluate("PROBE.ABLAGE.nachholen()"); pg.wait_for_function("!document.querySelector('.gp-hinweis')")
    auf(pg); ck('room again: it is kept after all', pg.locator('.gp-blatt').count() == 1)
    pg.context.close()

    # ---------------- a window that keeps nothing ----------------
    pg = seite(b, "IDBFactory.prototype.open = () => { throw new DOMException('verboten', 'SecurityError'); };"); auf(pg)
    ck('a browser that keeps nothing says so before one plans', 'privat' in pg.inner_text('.gp-hinweis'), pg.inner_text('.gp-hinweis'))
    pg.click('.gp-beispiel[data-b=hang] .gp-auf'); pg.wait_for_function("document.querySelectorAll('.gp-blatt').length === 1")
    ck('and works for this visit', namen(pg) == ['Garten am Hang'], json.dumps(namen(pg)))
    pg.context.close()
    # ---------------- on a phone: that is where a link arrives ----------------
    pg = seite(b, viewport={'width': 390, 'height': 664}, has_touch=True, is_mobile=True); auf(pg)
    ck('on a phone: nothing to roll sideways, the heading has a line of its own', pg.evaluate("document.documentElement.scrollWidth <= innerWidth && document.querySelector('.gp-gaerten h2').getBoundingClientRect().width > 280"),
       pg.evaluate("[document.documentElement.scrollWidth, document.querySelector('.gp-gaerten h2').getBoundingClientRect().width]"))
    link = pg.evaluate("async () => PROBE.TEILEN.alsLink(PROBE.TEILEN.pruefe(await (await fetch('../beispiele/hang.json')).json()).paket).link")
    auf(pg, link); pg.wait_for_selector('dialog.gp-gast[open]')
    ck('a garden received is there at one glance, plan, words and both buttons', pg.evaluate('''() => { const d = document.querySelector('dialog.gp-gast'), k = [...d.querySelectorAll('.gp-knopf')].map(e => e.getBoundingClientRect());
      return d.scrollHeight <= d.clientHeight + 1 && k.length === 2 && k.every(r => r.top >= 0 && r.bottom <= innerHeight && r.left >= 0 && r.right <= innerWidth && r.height >= 34); }'''))
    pg.screenshot(path=os.path.join(OUT, '8-handy.png'))
    pg.tap('dialog.gp-gast [data-tu=nimm]'); pg.wait_for_function("PROBE.offen && PROBE.offen.name === 'Garten am Hang'"); ck('a tap opens it', True)
    pg.context.close()
    ck('nothing is missing', not fehlt, json.dumps(fehlt[:6]))
    ck.errors(errs); ck.done()
