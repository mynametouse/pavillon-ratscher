# The own house in its own colours (viz3/src/grund/welt/haus_wahl.js, haus_look.js, bau/bau_aussehen.js): a click on the house in the picture, wall, roof and door chosen in its properties.
# The house changes where it stands, only there, one step of „Rückgängig“ each; it stays that way when the page is loaded again, moved in a draft and in the evening.
#   bash viz3/planer/bauen.sh viz3/dist/planer && python3 viz3/test/run.py --serve planer_haus
import sys, os, json, re
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import lib
port = sys.argv[1]
OUT = lib.out('planer_haus'); ck = lib.Checks('planer_haus'); errs = []
# what the house is made of, what hangs on its thing of today, and the colour of its walls in the picture
HAUS = """() => { const g = HAEUSER.dinge.get('haus1'), r = HEUTE.get('haus1').root; let n = 0; r.traverse(o => { if (o.isMesh && o.name !== 'abendlicht') n++; });
  return { stoffe: g.children.filter(m => m.name.startsWith('haus1/')).map(m => m.name.slice(6)).sort(), drin: g.parent === r, gruppen: r.children.length, netze: n, tueren: (g.userData.tueren || []).map(t => t.art).join(),
    licht: g.children.filter(m => m.name === 'abendlicht').length, da: +r.quaternion.y.toFixed(3) }; }"""
WAND = """() => { const g = HAEUSER.dinge.get('haus1'), m = g.children.find(q => q.name === 'haus1/' + (window.STOFF || 'putz')), c = m.geometry.attributes.color, n = Math.min(400, c.count); let s = [0, 0, 0]; for (let i = 0; i < n; i++) { s[0] += c.getX(i); s[1] += c.getY(i); s[2] += c.getZ(i); } return s.map(v => +(v / n).toFixed(3)); }"""
DA = "([t, v]) => [...document.querySelectorAll(`#ggeig [data-hw=\"${t}\"]`)].find(e => e.dataset.v === JSON.stringify(v))"
CHIP = "([t, v]) => { const b = [...document.querySelectorAll(`#ggeig [data-hw=\"${t}\"]`)].find(e => e.dataset.v === JSON.stringify(v)); b.scrollIntoView({ block: 'center' }); const r = b.getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; }"
with lib.browser() as b:
    ctx = b.new_context(viewport={'width': 1280, 'height': 700}); lib.preset(ctx)
    ctx.route('**/*', lambda r: r.continue_() if 'localhost' in r.request.url or r.request.url.startswith(('data:', 'blob:')) else r.abort())
    pg = ctx.new_page(); pg.on('pageerror', lambda e: errs.append('PAGEERR ' + str(e))); E = pg.evaluate
    pg.on('console', lambda m: errs.append('CONSOLE ' + m.text[:300]) if m.type == 'error' and not re.search('ERR_FAILED|Content Security Policy', m.text) else None)
    def lade():
        pg.goto(f'http://localhost:{port}/planer/garten.html?beispiel=eben&gg&novoegel', wait_until='commit')
        pg.wait_for_function("window.PAV_LOADED && document.body.dataset.gg === '1' && window.GBAU && GBAU.on && window.HAUSWAHL && window.GGNEU", timeout=240000)
        # (the plan one looks at while it loads goes away a moment after the garden stands; the welcome does not come to a test)
        pg.wait_for_function("document.elementFromPoint(innerWidth * 0.6, innerHeight * 0.45)?.tagName === 'CANVAS'", timeout=60000); pg.wait_for_timeout(300)
    # (the panel is drawn anew a frame after each choice, on a slow computer a good while later: the button has to be there first, and to be marked afterwards)
    def waehle(teil, wert):
        pg.wait_for_function(DA, arg=[teil, wert], timeout=30000); x, y = E(CHIP, [teil, wert]); pg.mouse.click(x, y); pg.wait_for_function(DA + "?.getAttribute('aria-pressed') === 'true'", arg=[teil, wert], timeout=30000)
    lade()
    if os.environ.get('LANGSAM'): ctx.new_cdp_session(pg).send('Emulation.setCPUThrottlingRate', {'rate': float(os.environ['LANGSAM'])})  # (how it goes on a slower computer)
    vor = E(HAUS); ck('the house stands there as guessed', vor['drin'] and vor['gruppen'] == 1 and len(vor['stoffe']) > 3, json.dumps(vor))

    # --- a click on the house in the picture opens its properties
    PUNKT = """() => { const d = GRUNDSTUECK.bestand.find(q => q.id === 'haus1'), P = d.grundriss, m = [P.reduce((s, q) => s + q[0], 0) / P.length, P.reduce((s, q) => s + q[1], 0) / P.length], v = new THREE.Vector3(m[0], KERN.ground(...m) + (d.first || 5) * 0.8, -m[1]).project(GAME.cam);
      return [(v.x + 1) / 2 * innerWidth, (1 - v.y) / 2 * innerHeight]; }"""
    # (the view flies to its place first; a notice that lies over the house goes away with the first click, as it does for a person. A click lets go of what is chosen and takes it again
    # a moment later: chosen and shown, both have to be there, or a second click on a slow computer finds the panel of the first one with nothing chosen)
    for _ in range(4):
        pg.wait_for_function('!GGANSICHT.fliegt', timeout=60000); pg.mouse.click(*E(PUNKT))
        try: pg.wait_for_function("GG.sel?.art === 'heute' && GG.sel.id === 'haus1' && document.querySelector('#ggeig .gp-hw')", timeout=15000); break
        except Exception: pass
    Z = E("({ sel: GG.sel && [GG.sel.art, GG.sel.id], reihen: [...document.querySelectorAll('#ggeig .gp-hw > label:first-child')].map(e => e.textContent), text: document.querySelector('#ggeig').innerText })")
    ck('a click on the house opens „So sieht es aus“ with wall, roof, windows, shutters and door', Z['sel'] == ['heute', 'haus1'] and {'Wand', 'Dach', 'Fensterrahmen', 'Fensterläden', 'Haustür'} <= set(Z['reihen']), json.dumps(Z, ensure_ascii=False)[:600])
    lib.page_shot(pg, OUT, 'feld')

    # --- another wall, another roof, one step each
    waehle('wand', 'klinker'); K = E(HAUS)
    ck('bricks: the walls are of another material, the house stands once and has its doors', 'klinker' in K['stoffe'] and K['gruppen'] == 1 and K['drin'] and K['tueren'] == vor['tueren'], json.dumps(K))
    waehle('wandfarbe', '#4f4c4b'); E("window.STOFF = 'klinker'"); F = E(WAND); waehle('wandfarbe', '#dcd6cb'); H = E(WAND)
    ck('the colour of the bricks follows', sum(H) > 2.5 * sum(F), json.dumps([F, H]))
    waehle('tuer', '#7b2f2a'); waehle('laeden', '#3f5a46')
    Z = E("({ an: [...document.querySelectorAll('#ggeig [data-hw][aria-pressed=true]')].map(e => e.dataset.hw + '=' + e.dataset.v), lager: Object.keys(localStorage).filter(k => k.endsWith('haus-aussehen-v1')).map(k => [k, JSON.parse(localStorage[k])]) })")
    ck('what is chosen is marked, and kept with this garden', all(q in Z['an'] for q in ['wand="klinker"', 'wandfarbe="#dcd6cb"', 'tuer="#7b2f2a"', 'laeden="#3f5a46"']) and len(Z['lager']) == 1 and Z['lager'][0][0].startswith('gp-beispiel-eben-'), json.dumps(Z))
    lib.page_shot(pg, OUT, 'klinker')
    for _ in range(5): E("GG.verlauf.zurueck()")
    Z = E(HAUS); L = E("Object.keys(localStorage).filter(k => k.endsWith('haus-aussehen-v1')).length")
    ck('five steps back: as it was guessed, nothing kept', Z == vor and L == 0, json.dumps([Z, L]))
    E("GG.verlauf.vor()"); ck('and one forward: bricks again', 'klinker' in E(HAUS)['stoffe'])

    # --- a house turned in the draft stays turned in another colour; in the evening the light falls from its windows, once
    E("GGBEST.drehe('h:haus1', 15)"); da = E(HAUS)['da']
    E("CLOCK.t = Math.floor(CLOCK.t / 1440) * 1440 + 23.5 * 60; DN.update(true); 0"); pg.wait_for_function('ABENDLICHT.k > 0.5', timeout=60000); a = E(HAUS)
    waehle('wand', 'holz'); pg.wait_for_function("HAEUSER.dinge.get('haus1').children.some(m => m.name === 'abendlicht')", timeout=30000); Z = E(HAUS)
    ck('boards on a house that was turned, in the evening: it stays as the draft has it, its light with it', 'holz' in Z['stoffe'] and abs(da) > 0.05 and Z['da'] == da and Z['gruppen'] == 1 and a['licht'] == Z['licht'] == 1, json.dumps([a, Z]))

    # --- loaded again
    lade(); Z = E(HAUS); ck('loaded again the house is of boards', 'holz' in Z['stoffe'] and Z['tueren'] == vor['tueren'], json.dumps(Z))
    E("GG.waehle('heute', 'haus1')"); pg.wait_for_function("document.querySelector('#ggeig [data-hw-alt]')", timeout=30000)
    E("document.querySelector('#ggeig [data-hw-alt]').click()"); pg.wait_for_function("!document.querySelector('#ggeig [data-hw-alt]') && document.querySelector('#ggeig .gp-hw')", timeout=30000); Z = E(HAUS)
    ck('„Alles wie geschätzt“ takes it back', Z['stoffe'] == vor['stoffe'], json.dumps(Z))
ck.errors(errs)
ck.done()
