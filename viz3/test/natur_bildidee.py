# V69 (Falko, 28.12.2026, 9:18: „Grundsätzlich möchte ich auch Verbesserungen, die der allgemeine Gartenplaner entwickelt … Die sollen auch im Privatgartenprojekt zur Verfügung stehen“;
# 1.1.2027, 1:27: a thing out of a picture right into the garden, in 3D): the window „Ideen“ (src/grund/ideen/, docs/planer/ideen.md) in Falko's own garden. What it can do is walked through in
# planer_ideen; here only what is different: where it is found, whose files it borrows, whose photo a dropped file is.
#   ecke   the line in the library, a picture from the clipboard, its corner in today's garden, taken back again
#   raum   one thing of the picture in three dimensions: made from files of the planner's folder, set down, still there after a reload, in the list of costs (a usual thing like this bench is
#          built after the planner's own pattern book since V71, its id begins with eigen-b; out of its picture alone: eigen-m)
#   foto   a bare file dropped on the garden: on the left it is a photo for the notebook, on the right an idea
#   tuer   „Genau nachbauen“ (Falko, 1.1.2027: „für mich und die Tester“): he opens a link once, from then on his own garden asks the door of the test website too (played here)
#   quellen  his own boards at Pinterest by his name, a pin through the service of the test website (F20; everything else of it: planer_ideen_quellen)
#   link   what was built after a picture goes along when he shows his garden to somebody: in the link, and in the file (V75)
#   haus   a garden house out of a picture (F23, 1.1.2027, 20:56): one walks into it, and watches how it comes to be (everything else of it: planer_ideen_nutzen, planer_ideen_aufbau)
#   bash tools/browser_lock.sh python3 viz3/test/run.py --port 9361 --serve natur_bildidee[:ecke|raum|foto|tuer|quellen|link|haus]
import base64, json, os, re, shutil, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import lib
port = sys.argv[1]; TEILE = lib.parts(['ecke', 'raum', 'foto', 'tuer', 'quellen', 'link', 'haus']); OUT = lib.out('natur_bildidee'); ck = lib.Checks('natur_bildidee'); errs = []; NETZ = []
BILDER = os.path.join(lib.ROOT, 'viz3', 'planer', 'beispiele', 'bilder'); foto = lambda n: open(os.path.join(BILDER, n + '.webp'), 'rb').read()
# (on the website the planner's folder lies beside this garden; where only this garden was built, its models come from the source)
DA = os.path.join(lib.ROOT, 'viz3', 'dist', 'planer', 'blick')
if not os.path.exists(os.path.join(DA, 'liste.json')): shutil.copytree(os.path.join(lib.ROOT, 'viz3', 'planer', 'blick'), DA, dirs_exist_ok=True)

with lib.browser() as b:
    pg = lib.page(b, 1280, 631, errs, tier='schnell'); E = pg.evaluate; pg.set_default_timeout(120000)
    pg.on('request', lambda r: NETZ.append((r.method, r.url)))
    J = lambda js: json.loads(E('JSON.stringify(' + js + ')') or 'null')
    def steps(n=4, dt=0.05): E(f"(() => {{ for (let i = 0; i < {n}; i++) GAME.step({dt}); }})()")
    def bis(js, sek=120):
        for _ in range(int(sek / 0.25)):
            if E('!!(' + js + ')'): return True
            pg.wait_for_timeout(250); steps(1)
        return False
    def auf():
        lib.garten(pg, port, '?gg&lage=echt&modus=garten&bauphase=0'); ok = bis('window.GG && GG.on && GPLAN.ready && window.IDEEN && GBAU.on', 150); steps(4)
        E("document.querySelector('#ggneu:not([hidden])') && GGNEU.zu(); 0"); return ok
    def bringe(was, dateien, x=.6):
        """paste, or a drop on the garden: files as [(name, type, bytes)]; x: how far from its left edge"""
        E("""([was, F, x]) => { const d = new DataTransfer(); for (const [n, t, b] of F) d.items.add(new File([Uint8Array.from(atob(b), c => c.charCodeAt(0))], n, { type: t }));
          if (was === 'paste') return void document.dispatchEvent(new ClipboardEvent('paste', { clipboardData: d, bubbles: true, cancelable: true }));
          const c = document.querySelector('#stage canvas'), r = document.querySelector('#p-3d').getBoundingClientRect();
          for (const t of ['dragover', 'drop']) c.dispatchEvent(new DragEvent(t, { bubbles: true, cancelable: true, dataTransfer: d, clientX: r.left + r.width * x, clientY: r.top + r.height / 2 })); }""",
          [was, [[n, t, base64.b64encode(q).decode()] for n, t, q in dateien], x])
    # (a picture that was chosen stands large over the garden, and nothing of it has been looked at: Falko, 1.1.2027, 19:20. Taken as a whole it has its chips)
    DA = "IDEEN.U.seite === 'idee' && !IDEEN.U.warte && !!document.querySelector('#gpideengross canvas.b')"; IDEE = "IDEEN.U.seite === 'idee' && !IDEEN.U.warte && document.querySelectorAll('#gpideen .gp-id-marken .gg-chip.on').length > 0"
    def antippen(x, y): bis(DA, 120); r = E("(r => [r.x, r.y, r.width, r.height])(document.querySelector('#gpideengross canvas.b').getBoundingClientRect())"); pg.mouse.click(r[0] + r[2] * x, r[1] + r[3] * y)
    def ganz(): bis(DA, 120); pg.click('#gpideen [data-id=ganzeidee]'); return bis(IDEE, 120)
    chips = lambda: E("[...document.querySelectorAll('#gpideen .gp-id-marken .gg-chip.on')].map(e => e.innerText.trim())")
    bild = lambda n: lib.page_shot(pg, OUT, n)
    fremd = lambda: [u for _, u in NETZ if not re.match(r'(https?://(localhost|127\.0\.0\.1)|data:|blob:)', u)]
    ck('the garden of today stands', auf())

    if 'ecke' in TEILE:
        q = J("(t => t && [t.title, Math.round(t.getBoundingClientRect().height), !!document.elementFromPoint(t.getBoundingClientRect().x + 20, t.getBoundingClientRect().y + 15).closest('.gp-id-tuer')])(document.querySelector('.gp-id-tuer'))")
        ck('the library has a key for it beside the search, and nothing lies on it', q and 'Pinterest' in q[0] and q[1] >= 30 and q[2], q); pg.click('.gp-id-tuer'); ck('… that opens the window', bis("!document.querySelector('#gpideen').hidden && IDEEN.U.an", 20)); bild('01-fenster')
        NETZ.clear(); bringe('paste', [('bild.webp', 'image/webp', foto('ecke-haengematte-tag'))]); ck('a picture stands there large, and nothing of it is looked at by itself', bis(DA, 60) and not any('/blick/auge-' in u for _, u in NETZ), [u for _, u in NETZ if 'blick' in u][:4]); bild('02-gross'); ck('„Ganze Idee übernehmen“: it is looked at', ganz()); c = chips(); ck('and called what it is', 'Hängematte' in c, c); bild('02-erkannt')
        ck('by the small models of the planner’s folder', any('/planer/blick/auge-' in u for _, u in NETZ) and not any(re.search(r'//[^/]+/blick/', u) for _, u in NETZ), [u for _, u in NETZ if 'blick' in u][:4])
        n = E('GBAU.state.items.length'); pg.click('#gpideen button:has-text("In meinen Garten")'); ck('the place for its corner is shown first', bis("document.querySelector('#gpideen button') && [...document.querySelectorAll('#gpideen button')].some(k => k.innerText.trim() === 'Hier hinstellen')", 60)); bild('03-hier')
        pg.click('#gpideen button:has-text("Hier hinstellen")'); ck('one more click, and it stands there', bis(f'GBAU.state.items.length > {n}', 60), E('GBAU.state.items.length')); steps(12); pg.wait_for_timeout(1500); steps(4); bild('04-steht')
        E("document.activeElement.blur && document.activeElement.blur(); 0"); pg.keyboard.press('Control+z'); ck('Ctrl + Z takes the whole corner back', bis(f'GBAU.state.items.length === {n}', 20), E('GBAU.state.items.length'))
        # (1.1.2027, a tester's walk on a laptop: who walks through the garden has the menus away – the pasted picture stood large on the screen, its window was nowhere)
        E("IDEEN.zeige(false); GG.ansicht('fuss'); 0"); bis('!GGANSICHT.fliegt && GG.ansichtNow() === "fuss"', 40); steps(6); E('GGNUR.setze(true); 0'); steps(2); weg = E('!!GGNUR.an')
        bringe('paste', [('bild.webp', 'image/webp', foto('ecke-haengematte-tag'))]); da = bis("!GGNUR.an && (r => r.width > 200 && !!document.elementFromPoint(r.x + r.width / 2, r.y + 20)?.closest('#gpideen'))(document.querySelector('#gpideen').getBoundingClientRect())", 20)
        ck('on foot, with the menus away, a pasted picture brings its window along', weg and da, [weg, da]); bis(DA, 60); bild('06-zu-fuss'); E("IDEEN.zeige(false); GG.ansicht('vogel'); 0"); bis('!GGANSICHT.fliegt && GG.ansichtNow() === "vogel"', 40)

    if 'raum' in TEILE:
        # (the idea before still lies there: wait for the new one, and until its picture has been laid out)
        E("window.__alt = IDEEN.U.I || 1; 0"); NETZ.clear(); bringe('paste', [('bild.webp', 'image/webp', foto('ecke-abendbank-tag'))]); bis("IDEEN.U.I && IDEEN.U.I !== window.__alt", 60); antippen(.46, .62)
        ck('a tap on the bench cuts it out, and there are ways to choose from', bis("!!document.querySelector('#gpideen [data-id=dschnell]')", 120) and J("(S => [S.raum, S.muster, S.bau])(IDEEN.ding.S)") == ['', '', ''], E("document.querySelector('#gpideen').innerText.slice(0, 400)")); bild('05a-wege'); pg.click('#gpideen [data-id=dschnell]'); ck('„Schnell aus dem Foto“: this very thing is made in three dimensions', bis("['da', 'nichts'].includes(IDEEN.ding.S.raum)", 240)); K = J("(S => ({ raum: S.raum, was: S.was, mass: S.K && S.K.mass, n: S.K && S.K.idx.length / 3 }))(IDEEN.ding.S)"); steps(2); bild('05-raeumlich')
        ck('… a body as large as such things are', K['raum'] == 'da' and .5 < K['mass'][1] < 1.3 and K['n'] > 1500, json.dumps(K)); n = E('GBAU.state.items.length')
        for _ in range(3):
            k = pg.locator('#gpideen [data-id=dhin]')
            if k.count() and E('GBAU.state.items.length') == n: k.first.click(); bis(f'GBAU.state.items.length > {n}', 6)
        D = J("GBAU.state.items.flatMap(i => (i.o && i.o.moebel) || []).map(m => m.d)"); ck('it stands in the garden', E('GBAU.state.items.length') > n and any(re.match('eigen-[mb]', d) for d in D), D); steps(8); pg.wait_for_timeout(1200); steps(3); bild('06-steht')
        ck('nothing of the picture went anywhere', not fremd() and all(m == 'GET' for m, _ in NETZ), fremd()[:3]); nr = next((d.split('-')[-1] for d in D if re.match('eigen-[mb]', d)), '')
        ck('after a reload', auf()); q = E(f"(async () => {{ for (let i = 0; i < 60 && !IDEEN.eigen.von('{nr}'); i++) await new Promise(r => setTimeout(r, 250)); const R = IDEEN.eigen.von('{nr}'); return R ? [!!(R.raum || R.plan), !!(R.bild && R.bild.size > 500), GBAU.state.items.some(i => JSON.stringify(i.o || '').includes('{nr}'))] : null; }})()"); ck('… it is still there, body and picture', q and all(q), q)

    if 'haus' in TEILE:
        PLAN = open(os.path.join(lib.ROOT, 'viz3', 'extra', 'planer-ideen', 'plaene', 'gartenhaus.json'), encoding='utf8').read()
        # (where there is the most room, inside the fence)
        nr = E("""async t => { const f = GGSCHAU.frei(null), B = GPLAN.site().boundary, X = B.map(p => p[0]), Y = B.map(p => p[1]); let o = null;
          for (let x = Math.min(...X); x < Math.max(...X); x++) for (let y = Math.min(...Y); y < Math.max(...Y); y++) { let m = 0; for (let i = -5; i <= 5; i++) for (let j = -5; j <= 5; j++) m += f(x + i, y + j); if (!o || m > o[2]) o = [x, y, m]; }
          const K = await IDEEN.bau.baue(t); if (K.fehler) throw new Error(K.fehler); const R = await IDEEN.eigen.dazu(await IDEEN.bau.stueck(K, {})), M = R.mass, r = v => Math.max(.3, +v.toFixed(1));
          return GBAU.add('ding', o[0], o[1], { az: 90, genau: true, o: { w: r(M[0]), d: r(M[2]), h: r(M[1]), moebel: [{ d: IDEEN.eigen.id(R), x: 0, y: 0, az: 90 }] } }); }""", PLAN)
        E("""nr => { window.HAUS = { D: () => Object.values(DOORS).filter(d => d.gbau === nr), n: D => [-D.a[1] * D.sign, D.a[0] * D.sign],
          vor(l) { const D = HAUS.D()[0], n = HAUS.n(D), P = GAME.P; P.mode = 'walk'; P.x = D.pos[0] + n[0] * l; P.y = D.pos[1] + n[1] * l; P.feet = KERN.ground(P.x, P.y) || 0; P.vz = 0; P.air = false; P.yaw = P.body = (Math.atan2(-n[0], -n[1]) * 180 / Math.PI + 360) % 360; P.pitch = -6; GAME.step(.1); return 0; },
          wo() { const D = HAUS.D()[0], n = HAUS.n(D); return +((GAME.P.x - D.pos[0]) * n[0] + (GAME.P.y - D.pos[1]) * n[1]).toFixed(2); } }; }""", nr)
        ck('a garden house out of a picture: its leaves hang on their hinges', bis('HAUS.D().length >= 6', 90), E('HAUS.D().length')); steps(6)
        E("IDEEN.zeige(false); GG.waehle(null); GG.ansicht('fuss'); 0"); bis('!GGANSICHT.fliegt && GG.ansichtNow() === "fuss" && !!window.PLAY', 40); E('HAUS.vor(1.5)'); ck('before its door: E opens it', bis("PLAY.best && PLAY.best.label() === 'Tür öffnen'", 10), E("PLAY.best ? PLAY.best.label() : ''")); bild('10-haus')
        pg.keyboard.press('e'); ck('it opens', bis('HAUS.D()[0].t === 1', 20), E('HAUS.D()[0].t')); E('HAUS.vor(1.5)'); E('GAME.step(1.8, 1); 0'); ck('one walks in', E('HAUS.wo()') < -.5, E('HAUS.wo()')); bild('11-drinnen')
        E("GG.ansicht('vogel'); 0"); bis('!GGANSICHT.fliegt && GG.ansichtNow() === "vogel"', 40); E(f"GG.falt.setze('eig', true); GG.waehle('bau', {json.dumps(nr)}); 0"); ck('chosen, it has „Zuschauen“', bis("!!document.querySelector('#ggeig [data-schau=zu]')", 30)); pg.click('#ggeig [data-schau=zu]'); ck('the film of it begins with what carries everything', bis("(k => k && k.innerText.includes('Fundament'))(document.querySelector('#ggschau .gg-schau-karte'))", 40), E("(k => k && k.innerText)(document.querySelector('#ggschau .gg-schau-karte'))"))
        q = J("(B => ({ N: B.N, da: B.F.da, alle: B.F.teile.length }))(GGSCHAU.B)"); E('GGSCHAU.B.spiel(false); GGSCHAU.B.zu(4); GGSCHAU.B.springe(); 0'); steps(2); z = E('GGSCHAU.B.F.da'); ck('piece by piece, in steps', q['N'] >= 5 and q['alle'] > 50 and q['da'] < z < q['alle'], [q, z]); bild('12-aufbau'); pg.keyboard.press('Escape'); ck('Esc ends it, and it stands there whole', bis("!GGSCHAU.an && !document.querySelector('#ggschau')", 20)); E(f'GBAU.remove({json.dumps(nr)}); GG.waehle(null); 0'); steps(4)

    if 'foto' in TEILE:
        E('IDEEN.zeige(false); 0'); steps(2); bringe('drop', [('garten.webp', 'image/webp', foto('ecke-teich-tag'))], .2); ck('a file on the left: a photo of one’s own garden, the notebook has it', bis("window.GGTAGEBUCH && (GGTAGEBUCH.an || document.body.dataset.ggtb === '1')", 30) and not E('IDEEN.U.an')); bild('07-tagebuch')
        pg.keyboard.press('Escape'); E("GGTAGEBUCH.zu && GGTAGEBUCH.zu(); 0"); bis("document.body.dataset.ggtb !== '1'", 10); bringe('drop', [('idee.webp', 'image/webp', foto('ecke-teich-tag'))], .8); ck('on the right: an idea', bis(DA, 120) and E("document.body.dataset.ggtb !== '1'"), E('IDEEN.U.seite'))
    if 'tuer' in TEILE:
        PLAN = open(os.path.join(lib.ROOT, 'viz3/extra/planer-ideen-ki/antworten/strandkorb.json'), encoding='utf8').read(); RUFE = []; NR = 'a' * 24
        def dort(r):
            q = r.request; k = {'access-control-allow-origin': '*', 'content-type': 'application/json'}
            # (behind the same door lies the library of rebuilt things, docs/planer/ideen-regal.md: here it has one, and takes none)
            if '/api/ding' in q.url: return r.fulfill(headers=k, body=json.dumps({'ok': True, 'L': [['kn0rb', 'Alter Strandkorb', 'dinge/sitzen', 'strandkorb', 1.3, 1.62, 1.26, 'c8b48a', -28, 13, 600, 1400, 'de', 'k1']]} if q.url.endswith('/api/dinge') else {'ok': True, 'P': {'kn0rb': {'plan': PLAN, 'view': {'turn': -28, 'tilt': 13}}}} if 'nr=kn0rb' in q.url else {'ok': False, 'grund': 'zu'}))
            RUFE.append((q.method, q.url, q.post_data or ''))
            if q.method == 'GET': return r.fulfill(headers=k, body=json.dumps({'ok': True, 'rest': 60}))
            L = [{'type': 'message_start', 'message': {'usage': {'input_tokens': 4200, 'output_tokens': 1}}}, {'type': 'content_block_delta', 'index': 0, 'delta': {'type': 'text_delta', 'text': PLAN}}, {'type': 'message_delta', 'delta': {'stop_reason': 'end_turn'}, 'usage': {'output_tokens': 5000}}, {'type': 'message_stop'}]
            r.fulfill(headers={**k, 'content-type': 'text/event-stream'}, body=''.join(f'event: {e["type"]}\ndata: {json.dumps(e)}\n\n' for e in L))
        ck('without his link nobody is asked', not E("localStorage.getItem('gp-tuer')") and not any('gartenprobe' in u for _, u in NETZ))
        # (the test server's page may only speak to itself; the published one may ask others, as this garden does for the weather)
        pg.close(); pg = lib.page(b, 1280, 631, errs, tier='schnell', bypass_csp=True); E = pg.evaluate; pg.set_default_timeout(120000); NETZ.clear(); pg.on('request', lambda r: NETZ.append((r.method, r.url))); pg.route('https://gartenprobe.pages.dev/**', dort)
        # (Falko, 1.1.2027, 17:54: „jetzt habe ich ausprobiert und konnte nicht mehr per Claude API nachbauen“ – that browser had never been let in, and the button was simply not there)
        pg.add_init_script("window.PLANER_FREI = true; window.open = (...a) => { (window.__auf = window.__auf || []).push(a); return null; };"); pg.goto(f'http://localhost:{port}/?gg&modus=garten&bauphase=0', wait_until='load'); auf(); bringe('paste', [('bild.webp', 'image/webp', foto('ecke-abendbank-tag'))]); bis(DA, 120); pg.wait_for_timeout(900)
        antippen(.46, .62); da = bis("!!document.querySelector('#gpideen [data-id=difrei]')", 120); steps(2); bild('08-zu'); q = E("document.querySelector('#gpideen .gp-id-direkt')?.innerText || ''")
        ck('a browser that was never let in: the button is there all the same and says what is missing', da and 'Genau nachbauen' in q and 'noch nicht freigeschaltet' in q and 'Mit meiner KI nachbauen' in q and not RUFE, q)
        pg.click('#gpideen [data-id=difrei]'); steps(2); ck('a click opens the way to it in a window of its own, the picture stays', J('window.__auf || []') == [['https://gartenprobe.pages.dev/auswertung#nachbau', 'gp-frei']] and bis("document.querySelector('#gpideen .gp-id-direkt').innerText.includes('neuen Fenster')", 10) and E("!!IDEEN.ding.S.M && !!document.querySelector('#gpideen canvas')"), J('window.__auf || []'))
        # (another document of the same address keeps the number, as planer/frei.html does in its window: this one hears of it)
        E("(async nr => { const f = document.createElement('iframe'); f.src = '/dateien.txt'; document.body.append(f); await new Promise(r => (f.onload = r)); f.contentWindow.localStorage.setItem('gp-tuer', nr); f.remove(); })('" + NR + "')"); da = bis("!!document.querySelector('#gpideen [data-id=dilos]')", 30); steps(2); bild('08-auf'); ck('let in there, it goes on here by itself: the real button, and the door was asked', da and [m for m, u, _ in RUFE] == ['GET'] and f'id={NR}' in RUFE[0][1], RUFE[:2])
        E("localStorage.removeItem('gp-tuer'); 0"); RUFE.clear()
        pg.goto('about:blank'); pg.goto(f'http://localhost:{port}/#nachbau={NR}', wait_until='load'); ok = bis(f"window.IDEEN && localStorage.getItem('gp-tuer') === '{NR}'", 90); ck('his link, opened once, is kept in this browser and leaves the address', ok and E('location.hash') == '', [ok, E('location.href')]); da = bis("document.body.innerText.includes('Freigeschaltet')", 20); bild('08-link'); ck('… and says so', da)
        auf(); bringe('paste', [('bild.webp', 'image/webp', foto('ecke-abendbank-tag'))]); bis(DA, 120); pg.wait_for_timeout(900)
        antippen(.46, .62); da = bis("!!document.querySelector('#gpideen [data-id=dilos]')", 120); steps(2); bild('09-genau'); ck('a tap on the bench: „Genau nachbauen“ is offered, and nothing has left yet', da and [m for m, _, _ in RUFE] and all(m == 'GET' for m, _, _ in RUFE), [m for m, _, _ in RUFE])
        pg.click('#gpideen [data-id=dilos]'); da = bis("IDEEN.ding.S.bau === 'da' && !IDEEN.ding.S.denkt", 120); steps(2); bild('10-gebaut'); P = [q for q in RUFE if q[0] == 'POST']; ck('Claude builds it: his number, the picture, where he tapped', da and len(P) == 1 and f'id={NR}' in P[0][1] and 'wo=0.' in P[0][1] and P[0][2].startswith('/9j/'), [len(P), P and P[0][1]])
        n = E('GBAU.state.items.length')
        for _ in range(3):
            k = pg.locator('#gpideen [data-id=dhin]')
            if k.count() and E('GBAU.state.items.length') == n: k.first.click(); bis(f'GBAU.state.items.length > {n}', 6)
        ck('and it stands in his garden', E('GBAU.state.items.length') > n); steps(8); pg.wait_for_timeout(900); steps(3); bild('11-steht'); W = [u for u in fremd() if not re.match(r'https://(gartenprobe\.pages\.dev/api/(nachbau\?id=|dinge?(\?|$))|fonts\.(googleapis|gstatic)\.com/)', u)]; ck('nobody else was asked', not W, W[:3]) # (the page's letters come from Google as ever)
        # F20 (Falko, 1.1.2027, 13:17: „wenn ich nach dem Erstellen … ein weiteres 3D-Objekt erstellen will, hat das nicht geklappt, weil dann immer nur das vorherige 3D-Objekt angezeigt wird“)
        NR = E('GBAU.state.items.slice(-1)[0].id'); ERST = 'IDEEN.U.seite === "liste" && !!document.querySelector("#gpideen [data-id=waehle]")'
        q = J("[...document.querySelectorAll('#gpideen .gp-id-tu button, #gpideen .gg-kopf-d button')].map(b => [b.dataset.id, b.innerText.trim(), (r => !!document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2)?.closest('[data-id]'))(b.getBoundingClientRect())])"); bild('11-naechstes')
        ck('it stands: „Nächstes Bild“ is the first key below it, „Neues Bild“ stands in the head, both in sight', [b[0] for b in q].count('neubild') == 2 and all(b[2] for b in q if b[0] == 'neubild'), q)
        # (… and the height beside it is the one of what stands there, in both directions)
        HOCH = f"GBAU.eigenMass(GBAU.state.items.find(i => i.id === {NR}))[1]"; zahl = lambda: (lambda t: float(t.split()[0].replace(',', '.')) / (100 if 'cm' in t else 1))(E("document.querySelector('#gpideen .gp-id-form output').innerText"))
        h0 = E(HOCH); E(f"GBAU.setze({NR}, {{}}, {{ f: 1.5 }}); 0"); steps(4); pg.wait_for_timeout(500); h1 = E(HOCH); ck('made larger in the garden the window says its new height', abs(h1 / h0 - 1.5) < .02 and abs(zahl() - h1) < .011, [h0, h1, zahl()])
        E("(e => { e.value = 400; for (const t of ['input', 'change']) e.dispatchEvent(new Event(t, { bubbles: true })); })(document.querySelector('#gpideen [data-dhoehe]')); 0"); steps(4); pg.wait_for_timeout(500); h2 = E(HOCH); ck('moved in the window it is that tall in the garden', abs(h2 - .48) < .011 and abs(zahl() - h2) < .011, [h2, zahl()]); E('GBAU.undo(); GBAU.undo(); 0'); steps(3)
        pg.click('#gpideen .gp-id-tu [data-id=neubild]'); ck('… and leads to the first page, where a picture comes in', bis(ERST, 10)); E("window.__alt = IDEEN.U.L[0]; 0")
        bringe('paste', [('zwei.webp', 'image/webp', foto('ecke-haengematte-tag'))]); da = bis("IDEEN.U.I && IDEEN.U.I !== window.__alt && " + DA, 120); ganz(); c = chips(); ck('the second picture is the one that is shown', da and 'Hängematte' in c, c)
        pg.click('#gpideen .gg-kopf-d [data-id=neubild]'); bis(ERST, 10); pg.click('#gpideen [data-id=stueck]'); bis("IDEEN.U.seite === 'ding'", 10); E('IDEEN.zeige(false); 0'); steps(2); pg.click('.gp-id-tuer'); ck('closed and opened again by its key it does not show the thing that stands already, but the first page', bis('IDEEN.an && ' + ERST, 10), E('IDEEN.U.seite'))
        pg.click('#gpideen [data-id=stueck]'); bis("IDEEN.U.seite === 'ding'", 10); E("window.__alt = IDEEN.U.L[0]; 0"); bringe('drop', [('drei.webp', 'image/webp', foto('ecke-abendbank-tag'))], .5); ck('a third one dropped on the garden while a thing is shown: that one is shown', bis("IDEEN.U.I && IDEEN.U.I !== window.__alt && IDEEN.U.seite === 'idee'", 60), E('IDEEN.U.seite'))
        # F20 (Falko, 1.1.2027, 13:17: „Also weder kleiner noch größer ziehen hat irgendeinen Effekt gehabt“): what is pulled is the thing itself, not only its frame
        IT = f'GBAU.state.items.find(i => i.id === {NR})'
        def K():
            steps(3); pg.wait_for_timeout(600); steps(3)
            # (in its own frame; the patch of earth below it is flat and does not count)
            return J("""(it => { const L = GB3D.LIVE.get(it.id), b = new THREE.Box3(), e = new THREE.Box3(), v = new THREE.Vector3(); GAME.scene.updateMatrixWorld(true); const M = L.group.matrixWorld.clone().invert();
              L.group.traverse(o => { if (!o.isMesh || !o.visible) return; o.geometry.computeBoundingBox(); e.copy(o.geometry.boundingBox).applyMatrix4(M.clone().multiply(o.matrixWorld)); if (e.max.y - e.min.y > .1 || e.min.y > .1) b.union(e); }); b.getSize(v);
              return { mass: GBAU.eigenMass(it), o: (o => [o.w, o.d, o.h])(GBAU.built(it).o), hoch: v.y, grund: v.x * v.z, undo: GBAU.ui.undo.length, d: it.o.moebel[0].d }; })(%s)""" % IT)
        mal = lambda a, b: [round(y / x, 3) for x, y in zip(a['mass'], b['mass'])]
        nah = lambda a, b, t=.03: abs(a - b) <= t * abs(b)
        k0 = K(); E(f"IDEEN.zeige(false); GG.ansicht('vogel'); GG.waehle('bau', {NR}); 0"); bis('!GGANSICHT.fliegt', 40); E(f"(it => GAME.orbit(205, 40, 13, [it.x, it.y, .6]))({IT})"); steps(6); pg.wait_for_timeout(600); steps(4)
        GRIFF = "[...document.querySelectorAll('#ggmasse .gg-masse-g')].map(e => (r => [r.left + r.width / 2, r.top + r.height / 2])(e.getBoundingClientRect()))"
        H = J(GRIFF); ck('chosen in the bird’s view it has its eight handles', len(H) == 8, H); bild('12-griffe')
        def zieh(h, um):
            """one of its handles so many times as far from its middle"""
            m = [sum(q[i] for q in J(GRIFF)) / 8 for i in (0, 1)]; z = [m[i] + (h[i] - m[i]) * um for i in (0, 1)]
            pg.mouse.move(*h); steps(1); pg.mouse.down(); pg.mouse.move((h[0] + z[0]) / 2, (h[1] + z[1]) / 2, steps=3); steps(2); pg.mouse.move(*z, steps=3); steps(2); bild('13-zieht'); pg.mouse.up(); return K()
        k1 = zieh(H[0], 1.9); f = mal(k0, k1); ck('pulled at a corner all of it grows, height and all, and the body in the garden with it', f[0] > 1.25 and max(f) - min(f) < .04 and nah(k1['hoch'] / k0['hoch'], f[1]) and nah(k1['grund'] / k0['grund'], f[0] * f[2], .06), [f, k0, k1]); bild('14-groesser')
        ck('… as one step of „Rückgängig“', k1['undo'] == k0['undo'] + 1); E('GBAU.undo(); 0'); ck('… that brings the old size back', K()['d'] == k0['d'])
        E(f"GG.waehle('bau', {NR}); 0"); steps(3); H = J(GRIFF); k2 = zieh(H[3], 1.6); f = mal(k0, k2); ck('pulled at one side it becomes longer, and nothing else of it changes', sum(abs(v - 1) < .01 for v in f) == 2 and max(f) > 1.15 and nah(k2['grund'] / k0['grund'], max(f), .05), f); E('GBAU.undo(); 0')
        E(f"GBAU.setOpt({NR}, 'h', 3); 0"); k3 = K(); f = mal(k0, k3); ck('a measure typed is its own, the other two go along', abs(k3['mass'][1] - 3) < .011 and max(f) - min(f) < .04 and nah(k3['hoch'] / k0['hoch'], f[1]), [f, k3['mass']])
        E(f"GBAU.setze({NR}, {{}}, {{ f: 1 / 1.1 }}); 0"); k4 = K(); ck('the two small keys: a tenth smaller', nah(k4['mass'][1], 3 / 1.1, .01) and nah(k4['hoch'] / k3['hoch'], 1 / 1.1)); E('GBAU.undo(); GBAU.undo(); 0'); K()
        E(f"GG.waehle('bau', {NR}); 0"); steps(4); q = J("[...document.querySelectorAll('.gb-chips [data-mal]')].map(b => [b.innerText.trim(), b.getBoundingClientRect().width > 0])"); ck('its properties have smaller and larger in sight at once', [b[0] for b in q] == ['−', '+', '½', '2 ×'] and all(b[1] for b in q), q); bild('15-eigenschaften')
        pg.click('.gb-chips [data-mal="2"]'); k5 = K(); ck('a click on „2 ×“: twice as large', all(nah(v, 2, .02) for v in mal(k0, k5)) and nah(k5['hoch'] / k0['hoch'], 2, .02), mal(k0, k5)); E('GBAU.undo(); 0')
        q = J(f"(i => [GBAU.lim(i), GBAU.eigenMass(i)])({{ typ: 'ding', o: {{ w: .6, d: .6, h: .9, moebel: [{{ d: 'laterne', x: 0, y: 0, az: 90 }}] }} }})"); ck('a thing of the catalogue is as large as it is sold: no handle that does nothing', q[1] is None and all(a == b for a, b in q[0].values()), q)
        E("IDEEN.zeige(false); GG.bibliothek.suche('strandkorb'); 0"); KARTE = "[...document.querySelectorAll('#ggbib .gg-card')].find(k => k.querySelector('b').textContent === 'Alter Strandkorb')"; BLOB = f"!!{KARTE}?.querySelector('.gg-bild img')?.src.startsWith('blob:')"
        # (the library is drawn on a frame of the page's own, and on a machine without a graphics card one comes only when a picture of the screen is taken: first the card, then the picture on it)
        da = False
        for _ in range(14):
            steps(2); pg.wait_for_timeout(600); bild('11b-regal'); da = E(f"{KARTE}?.querySelector('.gg-da')?.textContent === 'nachgebaut' && ({KARTE}.scrollIntoView({{ block: 'center' }}), {BLOB})")
            if da: break
        ck('what others have had built stands in his library, too, among its kind and with a picture', da); E(f"{KARTE}.click()"); ck('… one click, and he has it in his hand', bis("GG.armiert && GG.armiert.art === 'moebel' && GG.armiert.id.endsWith('-kn0rb')", 10)); E("GG.arm(null); GG.bibliothek.suche(''); 0"); steps(2)

    if 'quellen' in TEILE:
        # (the planner's folder of the website lies beside this garden and asks Pinterest for it: pinnwand.html)
        shutil.copy(os.path.join(lib.ROOT, 'viz3', 'planer', 'pinnwand.html'), os.path.join(lib.ROOT, 'viz3', 'dist', 'planer', 'pinnwand.html')); HOLT = []; NR = 'a' * 24
        def dort(r):
            u = r.request.url; HOLT.append(u); k = {'access-control-allow-origin': '*'}
            if '/api/holebild' in u: return r.fulfill(headers={**k, 'content-type': 'image/webp'}, body=foto('ecke-abendbank-tag'))
            r.fulfill(headers={**k, 'content-type': 'application/json'}, body=json.dumps({'ok': True, 'rest': 60}))
        def pinterest(r):
            P = [{'id': str(10 ** 11 + i), 'is_video': False, 'description': '', 'board': {'name': ['Lauben', 'Beete'][i % 2], 'url': f"/gartenfee_erfunden/{['lauben', 'beete'][i % 2]}/", 'pin_count': 9}, 'images': {'236x': {'url': f'https://i.pinimg.com/236x/aa/bb/cc/{i:032x}.jpg'}}} for i in range(6)]
            r.fulfill(headers={'content-type': 'application/javascript'}, body=re.search(r'callback=(\w+)', r.request.url)[1] + '(' + json.dumps({'status': 'success', 'data': {'user': {'full_name': 'Garten Fee'}, 'pins': P}}) + ')')
        pg.close(); pg = lib.page(b, 1280, 631, errs, tier='schnell', bypass_csp=True); E = pg.evaluate; pg.set_default_timeout(120000); pg.route('https://gartenprobe.pages.dev/**', dort); pg.context.route('https://widgets.pinterest.com/**', pinterest)
        pg.route('https://i.pinimg.com/**', lambda r: r.fulfill(headers={'content-type': 'image/webp', 'access-control-allow-origin': 'https://www.pinterest.com'}, body=foto('ecke-haengematte-tag')))
        pg.add_init_script(f"try {{ localStorage.setItem('gp-tuer', '{NR}') }} catch (e) {{}}"); auf(); pg.click('.gp-id-tuer'); ok = bis("!!document.querySelector('#gpideen [data-fsuche]') && !!document.querySelector('#gpideen [data-id=waehle]') && document.querySelectorAll('#gpideen [data-id=quelle]').length === 1", 20); bild('16-quellen'); ck('the window begins with the search, a place for a picture of his own and the key to his boards', ok)
        pg.click('#gpideen [data-id=quelle][data-w=pinterest]'); pg.fill('#gpideen [data-fpin]', 'gartenfee_erfunden'); pg.keyboard.press('Enter'); ck('his boards stand in his garden', bis("document.querySelectorAll('#gpideen .gp-id-pinnwaende li').length === 2", 30), E("document.querySelector('#gpideen').innerText.slice(0, 200)")); bild('17-pinnwaende')
        pg.click('#gpideen [data-id=pinbild]'); ok = bis("IDEEN.U.seite === 'idee' && !IDEEN.U.warte && !!IDEEN.werk.lauf(IDEEN.U.I).bild", 90); ck('a pin comes through the service of the test website, with his number, and can be read', ok and E('IDEEN.werk.lauf(IDEEN.U.I).bild.lesbar') and any(f'/api/holebild?id={NR}&u=https%3A%2F%2Fi.pinimg.com%2F736x%2F' in u for u in HOLT), HOLT[-2:])
    if 'link' in TEILE:
        PLAN = open(os.path.join(lib.ROOT, 'viz3', 'extra', 'planer-ideen', 'plaene', 'gartenhaus.json'), encoding='utf-8').read(); E("p => IDEEN.nimm({ text: p }).then(() => 0)", PLAN); ck('a thing after a plan', bis("IDEEN.U.seite === 'ding' && IDEEN.ding.S.bau === 'da' && !IDEEN.ding.S.denkt", 90)); n = E('GBAU.state.items.length')
        for _ in range(9):  # (two clicks; a slow machine needs its time between them)
            k = pg.locator('#gpideen [data-id=dhin]')
            if k.count() and E('GBAU.state.items.length') == n: k.first.click(); bis(f'GBAU.state.items.length > {n}', 8)
        IT = "GBAU.state.items.find(i => i.typ === 'ding' && /^eigen-b/.test(((i.o.moebel || [])[0] || {}).d || ''))"; TEIL = "(it => { const L = it && GB3D.LIVE.get(it.id); let n = 0; L && L.group.traverse(o => { if (o.isMesh) n += (o.geometry.index || o.geometry.attributes.position).count / 3; }); return Math.round(n); })(" + IT + ")"
        ck('it stands in his garden, of many parts', bis(TEIL + ' > 300', 40), E(TEIL)); q = J(TEIL); D = J(IT + '.o.moebel[0].d'); steps(4); bild('20-meiner'); ADR = E("GGTEILEN.link()"); ck('there is a link to it, short enough to send', '#entwurf=1.' in ADR and len(ADR) < 8000, len(ADR))
        TEXT = json.loads(E('GGDATEI.text()')); nr = D.split('-')[-1]; ck('the file has it, too', list((TEXT.get('bau') or {}).keys()) == [nr], list((TEXT.get('bau') or {}).keys())); ck('… and the states the garden remembers by itself do not carry it about', not E("'bau' in GGDATEI.paket(undefined, false)"))
        # (one garden at a time: two of them are too much for a small computer without a graphics card)
        pg.goto('about:blank'); p2 = lib.page(b, 1280, 631, errs, tier='schnell'); p2.set_default_timeout(240000); lib.boot(p2, port, '?gg&modus=garten&bauphase=0#' + ADR.split('#', 1)[1])
        def bei(js, sek=60):
            for _ in range(int(sek / .4)):
                if p2.evaluate('!!(' + js + ')'): return True
                p2.evaluate("GAME.step && GAME.step(.05); 0"); p2.wait_for_timeout(400)
            return False
        ck('somebody else opens it, who has nothing of it: the same thing, of the same parts', bei("window.GG && GG.on && window.IDEEN && !!(" + IT + ")", 90) and bei(f"({TEIL}) === {q}", 90) and p2.evaluate(IT + '.o.moebel[0].d') == D and p2.evaluate('IDEEN.eigen.S.ersatz') == 0, [q, p2.evaluate(TEIL), p2.evaluate('IDEEN.eigen.S.ersatz')]); lib.page_shot(p2, OUT, '21-drueben')
        p2.close()

    ck.errors([e for e in errs if 'Failed to load resource' not in e]); ck.done()
