# v25-pflege: „Pflege“ in the window „Werkzeuge“ (gg/gg_pflege.js, pflege/pf_*.js): nothing before it is opened; one large number, twelve months, the five largest
# works, in the library's place at Falko's window (1280 × 631); a month says what is done in it, a work what it comes from and „Woher?“ its page; the numbers follow
# the draft; Esc closes, the library is back. Pictures in out/natur_pflege/ for the eye.
#   bash tools/browser_lock.sh python3 viz3/test/run.py --port 9421 --serve natur_pflege
import sys, os, time, json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import lib

port = sys.argv[1]
SEC = sys.argv[2].split(',') if len(sys.argv) > 2 else ['arbeit', 'urlaub']
OUT = lib.out('natur_pflege')  # sections: arbeit (the works, ways to less, „Unsere Zeit“, a ready garden) · urlaub („Automatik“, „Urlaub“)
ck = lib.Checks('natur_pflege')

with lib.browser() as b:
    errs = []
    pg = lib.page(b, 1280, 631, errs, tier='mittel')
    E = pg.evaluate
    J = lambda js: json.loads(pg.evaluate('JSON.stringify(' + js + ')'))

    class Teil:  # one part: what goes wrong in it is its own failure, the next part still runs
        def __init__(self, name): self.name = name
        def __enter__(self): return self
        def __exit__(self, art, ex, tb):
            if ex is None or not isinstance(ex, Exception): return False
            ck('„' + self.name + '“ ran to its end', False, repr(ex)[:400]); return True

    def steps(n=4):
        for _ in range(n):
            E("GAME.step(0.05)")
        for _ in range(2):
            E("new Promise(r => requestAnimationFrame(() => r()))")

    def warte(js, s=60):
        t0 = time.time()
        while time.time() - t0 < s:
            if E(js): return True
            steps(1); time.sleep(0.1)
        return False

    shot = lambda n: lib.page_shot(pg, OUT, n)
    # does the camera stand in the garden, not behind the trees along its border?
    INNEN = "(() => { const P = GAME.P, R = Math.PI / 180; return GBREGELN.inP([P.tgt[0] + Math.sin(P.az * R) * Math.cos(P.el * R) * P.r, P.tgt[1] + Math.cos(P.az * R) * Math.cos(P.el * R) * P.r], GPLAN.site().boundary); })()"
    PAN = """(() => { const p = document.getElementById('ggpflege'); if (!p || p.hidden) return null; const r = p.getBoundingClientRect(), t = q => (p.querySelector(q) || {}).textContent || '';
      return { zahl: t('.gg-pf-z b'), satz: t('.gg-pf-z small'), m: p.querySelectorAll('.gg-pf-m').length, a: [...p.querySelectorAll('.gg-pf-k b')].map(e => e.textContent),
        std: [...p.querySelectorAll('.gg-pf-k i')].map(e => e.textContent), box: [r.left, r.top, r.right, r.bottom].map(Math.round), roll: p.querySelector('.gg-pf-b').scrollWidth - p.querySelector('.gg-pf-b').clientWidth }; })()"""
    try:
        lib.boot(pg, port, '?gg&modus=garten&lage=echt&bauphase=0')
        E("localStorage.removeItem('pav-gbau-v1'); localStorage.removeItem('pav-vs-v1')")
        steps(10)
        ck('nothing before it is asked for', J("[!document.getElementById('ggpflege'), !GGPFLEGE.stand.R]") == [True, True])
        lib.werkzeug(pg, 'pflege', 20000)
        warte("!!GGPFLEGE.stand.R", 60); steps(3)
        p = J(PAN)
        ck('today: one large number, twelve months, the five largest works, mowing first', p and p['zahl'].startswith('rund ') and 'Stunde' in p['zahl'] and p['m'] == 12 and len(p['a']) == 5 and p['a'][0] == 'Rasen mähen', json.dumps(p, ensure_ascii=False))
        ck('it stands in the library’s place, inside the window, nothing to scroll sideways', p['box'][0] >= 0 and p['box'][1] >= 60 and p['box'][3] <= 631 and p['roll'] <= 0 and E("getComputedStyle(document.getElementById('ggbib')).display") == 'none', json.dumps(p['box']))
        shot('1_heute')
        pg.click('#ggpflege [data-monat="5"]', timeout=20000); steps(1)
        ck('a month says what is done in it', E("document.querySelector('#ggpflege .gg-pf-mz').textContent").startswith('Juni: ') and E("document.querySelectorAll('#ggpflege .gg-pf-mz li').length") >= 3, E("document.querySelector('#ggpflege .gg-pf-mz').textContent"))
        pg.click('#ggpflege [data-monat="5"]', timeout=20000); steps(1)
        pg.click('#ggpflege [data-arbeit="rasen"]', timeout=20000); steps(1)
        pg.click('#ggpflege .gg-pf-w summary', timeout=20000); steps(1)
        t = E("document.querySelector('#ggpflege .gg-pf-d').textContent")
        ck('a work says what it comes from, „Woher?“ names the page', 'Rasen von heute' in t and 'Zeit für Grün' in t, t)
        n0 = E('GBAU.state.items.length')
        if 'arbeit' in SEC:
            with Teil('Wege'):
                # ways to less of it: nature first, one click builds, one takes it back
                ck('the ways are found', warte("!!GGPFLEGE.stand.L", 90), '')
                E("document.querySelector('#ggpflege .gg-pf-w').open = false"); steps(1)
                W = J("GGPFLEGE.stand.L.filter(w => w.zu === 'rasen').map(w => [w.id, w.art, +w.h.toFixed(1), w.preis])")
                print('note ways', json.dumps(J("GGPFLEGE.stand.L.map(w => [w.id, w.zu, w.art, +w.h.toFixed(1), w.preis])")), 'longest piece', J("+GGPFLEGE.stand.msTeil.toFixed(1)"), 'ms', flush=True)
                ck('three ways to less mowing, nature first', len(W) >= 3 and W[0][1] == 'natur' and W[-1][1] == 'technik', json.dumps(W))
                shot('2_arbeit')
                r0 = J("GGPFLEGE.stand.R.woche"); h0 = J("GGPFLEGE.stand.R.h")
                pg.click('#ggpflege [data-weg="wiese"]', timeout=20000); warte("!!GGPFLEGE.stand.L", 90); steps(25)
                h1 = J("GGPFLEGE.stand.R.h"); m = J("GBAU.state.items.filter(i => i.typ === 'wiese-frei').length")
                ck('„Einbauen“: the meadow lies in the draft, the hours are fewer', m >= 1 and h1 < h0 - 1, json.dumps([n0, m, h0, h1]))
                ck('the adviser has nothing against it', J("GBAU.warnings.filter(w => w.lvl === 'warn').map(w => w.text)") == [], json.dumps(J("GBAU.warnings.map(w => w.lvl + ' ' + w.text)"), ensure_ascii=False))
                # the camera looks at the largest piece from near, and what was planted has grown in
                KAM = "({ m: GAME.P.mode, r: +GAME.P.r.toFixed(1), d: +Math.min(...GBAU.state.items.filter(i => i.typ !== 'leitung').map(i => Math.hypot(i.x - GAME.P.tgt[0], i.y - GAME.P.tgt[1]))).toFixed(1) })"
                warte("GGPFBILD.stand.wuchs[0] === 0", 40); steps(10)
                k = J(KAM); w = J("GGPFBILD.stand.wuchs"); y = J("GBAU.state.items.filter(i => i.typ === 'wiese-frei').map(i => (GB3D.LIVE.get(i.id) || { group: { children: [] } }).group.children.map(m => [+m.scale.y.toFixed(3), +m.position.y.toFixed(3)]))")
                ck('the camera looks at the new meadow from near and from inside the garden, it has grown in', E(INNEN) and k['m'] == 'orbit' and k['d'] < 2 and k['r'] < 40 and w[1] >= m and all(abs(a - 1) < 0.01 and abs(b) < 0.02 for L in y for a, b in L), json.dumps([k, w, y]))
                shot('5_wiese')
                pg.click('#ggpflege [data-zurueck="wiese"]', timeout=20000); warte("!!GGPFLEGE.stand.L", 90); steps(4)
                ck('„Zurücknehmen“: as before', E('GBAU.state.items.length') == n0 and abs(J("GGPFLEGE.stand.R.h") - h0) < 0.01, json.dumps([E('GBAU.state.items.length'), J("GGPFLEGE.stand.R.h"), h0]))
            with Teil('Unsere Zeit'):
                # so much time we have
                pg.click('#ggpflege [data-seite="zeit"]', timeout=20000); steps(1)
                E("(() => { const t = document.querySelector('#ggpflege [data-ziel]'); t.value = 1; for (const k of ['input', 'change']) t.dispatchEvent(new Event(k, { bubbles: true })); })()"); steps(1)
                warte("!!GGPFLEGE.stand.F", 60); steps(1)
                F = J("({ r: GGPFLEGE.stand.F.reicht, w: GGPFLEGE.stand.F.woche, L: GGPFLEGE.stand.F.L.map(w => w.name), p: GGPFLEGE.stand.F.preis })")
                ck('one hour a week: a bundle that is enough, or honestly how far it goes', len(F['L']) >= 1 and (F['w'] <= 1.03 if F['r'] else F['w'] > 1), json.dumps(F, ensure_ascii=False))
                shot('6_zeit')
                g0 = E('GG.verlauf ? 1 : 0')
                pg.click('#ggpflege [data-pf="buendel"]', timeout=20000); warte("!!GGPFLEGE.stand.L && !!GGPFLEGE.stand.F", 90); steps(20)
                w1 = J("GGPFLEGE.stand.R.woche")
                ck('„Alles übernehmen“: the garden asks for no more than was said', abs(w1 - F['w']) < 0.12, json.dumps([w1, F['w'], J("GGPFLEGE.stand.gewohnt")]))
                JZ = J("[...document.querySelectorAll('#ggpflege .gg-pf-jz li')].map(l => l.innerText.replace(/\\s+/g, ' '))")
                ck('it says what is left to do through the year, what has been taken over, and leads on to the holiday', len(JZ) == 4 and JZ[0].startswith('Frühling') and E("document.querySelectorAll('#ggpflege [data-zurueck]').length") == len(F['L']) and E("!!document.querySelector('#ggpflege .gg-pf-weiter')"), json.dumps(JZ, ensure_ascii=False))
                shot('7_uebernommen')
                E("GG.verlauf.zurueck()"); steps(6); warte("!!GGPFLEGE.stand.L", 90)
                ck('one step back: everything as it was, habits too', E('GBAU.state.items.length') == n0 and J("GGPFLEGE.stand.gewohnt") == [] and abs(J("GGPFLEGE.stand.R.h") - h0) < 0.01, json.dumps([E('GBAU.state.items.length'), J("GGPFLEGE.stand.gewohnt"), J("GGPFLEGE.stand.R.h"), h0]))
            pg.click('#ggpflege [data-seite="arbeit"]', timeout=20000); steps(1)
        if 'urlaub' in SEC:
            warte("!!GGPFLEGE.stand.L", 90)
            with Teil('Automatik'):
                # what works by itself: a mower, its week by day only, does it run; a vegetable bed and a raised bed that will need water
                for typ, w, d, o in (('gemuese', 6.4, 2, "{ w: 6, d: 1.6 }"), ('hochbeet', 2.4, 1.6, "{}")):
                    E("(() => { const p = PFORT.ecke(GGPFLEGE.stand.K.raster(), %s, %s, { sonne: true }); window.__hb = p ? GBAU.ersetze([], [{ typ: '%s', x: p.x, y: p.y, az: p.az, o: %s }])[0] : 0; })()" % (w, d, typ, o))
                    steps(6); time.sleep(0.4); warte("!!GGPFLEGE.stand.L", 90); steps(6)
                ck('two beds have found a place', E('GBAU.state.items.length') == n0 + 2, str(E('GBAU.state.items.length')))
                steps(12)
                pg.click('#ggpflege [data-weg="maeher"]', timeout=20000); warte("!!GGPFLEGE.stand.L", 90); steps(20)
                pg.click('#ggpflege [data-seite="automatik"]', timeout=20000); steps(2)
                A = J("({ z: document.querySelector('#ggpflege .gg-pf-z b').textContent, d: [...document.querySelectorAll('#ggpflege .gg-pf-team li')].map(l => l.innerText.replace(/\\s+/g, ' ').slice(0, 220)), n: document.querySelectorAll('#ggpflege .gg-pf-st .z').length })")
                r = J("PFPLAN.woche(7).map(w => [w.key, w.tage])")
                ck('„Automatik“: the mower, whether it runs, its week in stripes', len(A['d']) >= 1 and 'Mähroboter' in A['d'][0] and A['n'] >= 3 and A['z'] != '', json.dumps(A, ensure_ascii=False))
                ck('… and only between two hours after sunrise and two before dusk', all(t is None or (t[0] >= 7 and t[1] <= 19.5) for w in r if w[0] == 'maehroboter' for t in w[1]), json.dumps(r))
                print('note adviser', json.dumps(J("GBAU.warnings.map(w => w.lvl + ' ' + w.text)"), ensure_ascii=False), 'product', J("GBAU.state.items.filter(i => i.typ === 'vs-maeher').map(i => i.o)"), 'camera', J("({ m: GAME.P.mode, r: +GAME.P.r.toFixed(1) })"), flush=True)
                shot('8_automatik')
                # „Zuschauen“: the clock goes to where it begins, once more and it is back
                u0 = J("CLOCK.t"); pg.click('#ggpflege [data-schau]', timeout=20000); steps(30)
                Z = J("({ t: +CLOCK.t.toFixed(0), an: (GBAU.state.items.filter(i => i.typ === 'vs-maeher').map(i => PFPLAN.fuer(i.id)))[0], r: +GAME.P.r.toFixed(1) })")
                ck('„Zuschauen“: the clock stands where the mower begins, the camera is near', Z['t'] % 1440 >= 600 and (Z['an'] or {}).get('warum') is not None and Z['r'] < 20, json.dumps(Z, ensure_ascii=False))
                if J("!!(window.ROBLEBEN && ROBLEBEN.S)"):
                    # with the devices at work it has left its station by then: the camera looks at the mower, not at an empty plate
                    WO = "(M => M && M.tut === 'maehen' ? +Math.hypot(M.x - GAME.P.tgt[0], M.y - GAME.P.tgt[1]).toFixed(1) : 99)(Object.values(ROBLEBEN.S.maeher)[0])"
                    for _ in range(40):
                        if J(WO) < 2: break
                        steps(2); time.sleep(0.25)
                    wo = J(WO); steps(10)
                    ck('… the mower is out on the lawn, in the middle of the picture', wo < 2, json.dumps([wo, J("Object.values(ROBLEBEN.S.maeher).map(M => [M.tut, +M.x.toFixed(1), +M.y.toFixed(1), +M.x0.toFixed(1), +M.y0.toFixed(1)])")]))
                shot('8_zuschauen')
                pg.click('#ggpflege [data-schau]', timeout=20000); steps(2)
                ck('… and once more puts the clock back', abs(J("CLOCK.t") - u0) < 5, json.dumps([u0, J("CLOCK.t")]))
            with Teil('Tropfrohr und Druck'):
                # a drip line with a clock: its line comes with it, the pressure it lacks with one click more – then everything runs
                pg.click('#ggpflege [data-seite="automatik"]', timeout=20000); steps(1)
                LI = "[...document.querySelectorAll('#ggpflege .gg-pf-team li')].map(l => [l.querySelector('b').textContent, l.querySelector('.gg-chip').textContent])"
                print('note tropf', json.dumps(J("(w => w && [w.id, +w.h.toFixed(2), w.preis, w.tun.dazu.map(d => d.typ)])((GGPFLEGE.stand.L || []).find(w => w.id === 'tropf'))")), flush=True)
                E("GGPFLEGE.tue('tropf')"); steps(4); warte("!!GGPFLEGE.stand.L", 90); steps(20)
                L1 = J(LI); ln = J("GBAU.state.items.filter(i => i.typ === 'leitung').map(i => [i.o.netz, i.o.von && i.o.von[0], i.o.nach && i.o.nach[0]])")
                ck('a drip line with a clock: the clock has its water line, what is missing is said', any('Gießuhr' in n and w == 'Druck fehlt' for n, w in L1) and any(x[0] == 'kalt' for x in ln), json.dumps([L1, ln], ensure_ascii=False))
                pg.click('#ggpflege [data-fix^="druck"]', timeout=20000); steps(4); warte("!!GGPFLEGE.stand.L", 90); steps(20)
                L2 = J(LI); z = E("document.querySelector('#ggpflege .gg-pf-z b').textContent")
                ck('„Druckstation dazu“: everything runs', all(w == 'läuft' for _, w in L2) and z == 'Alles läuft', json.dumps([z, L2, J("GBAU.state.items.map(i => i.typ)")], ensure_ascii=False))
                print('note adviser', json.dumps(J("GBAU.warnings.map(w => w.lvl + ' ' + w.text)"), ensure_ascii=False), flush=True)
                ck('nothing it has built is wrong in the adviser’s eyes', J("GBAU.warnings.filter(w => w.lvl === 'warn').map(w => w.text)") == [], json.dumps(J("GBAU.warnings.filter(w => w.lvl === 'warn').map(w => w.text)"), ensure_ascii=False))
                shot('8_alles_laeuft')
            with Teil('Urlaub'):
                # nobody is there for four weeks in a hot July: once without and once with helpers, day by day in the garden, and everything back afterwards
                ZU = "({ t: Math.round(CLOCK.t), e0: DN.e0, nah: GBSTAUDE.S.an, kl: (window.SITE_KLASSE || []).filter(k => k.id === 'pflege:gras').length, h: +BWHALM.U.tBwK.value.image.data[18 * 32 + 1].toFixed(3), mahd: BWHALM.U.uBwM.value.z > 0 })"
                vor = J(ZU)
                pg.click('#ggpflege [data-seite="urlaub"]', timeout=20000); warte("!!GGPFLEGE.stand.V", 30); steps(1)
                pg.click('#ggpflege [data-wochen="4"]', timeout=20000); steps(1)
                pg.click('#ggpflege [data-wetter="true"]', timeout=20000); steps(1)
                K = J("[...document.querySelectorAll('#ggpflege .gg-pf-karte')].map(k => k.innerText.replace(/\\n+/g, ' | '))")
                G = J("[...document.querySelectorAll('#ggpflege .gg-pf-gesch p')].map(p => p.textContent)")
                ck('„Urlaub“: without and with helpers side by side, a story in whole sentences', len(K) == 2 and 'Ohne Helfer' in K[0] and 'welk' in K[0] and all(g.endswith('.') for g in G) and len(G) >= 2, json.dumps([K, G], ensure_ascii=False))
                gleich = lambda a, b: abs(a['t'] - b['t']) <= 20 and all(a[k] == b[k] for k in ('e0', 'nah', 'kl', 'h', 'mahd'))
                ck('nothing changes in the garden before one asks for it', gleich(J(ZU), vor))
                E("GGPFLEGE.hin(); 0"); steps(30); ck('it goes to the bed, and stands in the garden', E(INNEN) and J("Math.min(...GBAU.state.items.filter(i => /beet|gemuese/.test(i.typ)).map(i => Math.hypot(i.x - GAME.P.tgt[0], i.y - GAME.P.tgt[1])))") < 2, ''); print('note camera', J("({ r: +GAME.P.r.toFixed(1), az: GAME.P.az, el: GAME.P.el, tgt: GAME.P.tgt.map(v => +v.toFixed(1)), beete: GBAU.state.items.filter(i => /beet|gemuese/.test(i.typ)).map(i => [i.typ, +i.x.toFixed(1), +i.y.toFixed(1)]) })"), flush=True)
                TAG = "(d => { const t = document.querySelector('#ggpflege [data-tag]'); t.value = d; for (const k of ['input', 'change']) t.dispatchEvent(new Event(k, { bubbles: true })); })(%d)"
                E(TAG % 1); steps(6); shot('9_tag1')
                E(TAG % 28); steps(20)
                S = J("({ s: GGPFBILD.stand, kl: (window.SITE_KLASSE || []).filter(k => k.id === 'pflege:gras').map(k => [k.k, k.rang]), m: new Date((DN.e0 + Math.floor(CLOCK.t / 1440)) * 864e5).getUTCMonth() + 1, wort: document.querySelector('#ggpflege [data-tagwort]').textContent, h: +BWHALM.U.tBwK.value.image.data[18 * 32 + 1].toFixed(3) })")
                ck('the garden shows it: the grass of that day, the raised bed hangs, the calendar stands in July', S['m'] == 7 and any(r == -1 for _, r in S['kl']) and len(S['s']['welk']) >= 2 and abs(S['h'] - S['s']['cm'] / 100) < 0.002, json.dumps(S, ensure_ascii=False))
                shot('9_urlaub_ohne')
                pg.click('#ggpflege [data-wer="mit"]', timeout=20000); steps(20)
                S = J("({ kl: (window.SITE_KLASSE || []).filter(k => k.id === 'pflege:gras').map(k => [k.k, k.rang]) })")
                W2 = J("GGPFBILD.stand.welk")
                ck('… with helpers it stays short where the mower goes, the raised bed is fresh', any(r == -0.5 and k == 17 for k, r in S['kl']) and W2 == [], json.dumps([S, W2]))
                shot('10_urlaub_mit')
                ms = J("(() => { const L = []; for (let d = 1; d <= 28; d++) { const t = performance.now(); GGPFLEGE.zeigTag(d); L.push(+(performance.now() - t).toFixed(1)); } return L; })()")
                print('note a day shown costs ms', json.dumps(ms), 'probe', J("(() => { const t = performance.now(); GGPFLEGE.urlaub({ m: 6 }); return +(performance.now() - t).toFixed(1); })()"), flush=True)
                E("GGPFLEGE.urlaub({ m: 7 }); GGPFLEGE.zeigTag(28)")
                pg.click('#ggpflege [data-pf="spiel"]', timeout=20000)
                t0 = time.time()
                while time.time() - t0 < 25 and not E("GGPFLEGE.stand.ur.tag >= 4 && GGPFLEGE.stand.ur.tag < 28"): steps(1); time.sleep(0.05)
                ck('„Im Garten ansehen“ plays the days', E("GGPFLEGE.stand.ur.tag") >= 4, str(E("GGPFLEGE.stand.ur.tag")))
                E("GGPFLEGE.spiele(false)"); shot('11_spiel')
                pg.click('#ggpflege [data-seite="arbeit"]', timeout=20000); steps(4)
                nach = J(ZU)
                ck('leaving the page puts date, light, lawn and plants back', gleich(nach, vor) and J("GGPFBILD.stand.welk.length") == 0, json.dumps([vor, nach]))
            with Teil('Rückgängig'):
                E("for (let i = 0; i < 20 && GBAU.state.items.length > %d; i++) GG.verlauf.zurueck()" % n0); steps(6); warte("!!GGPFLEGE.stand.L", 90)
                ck('undone step by step, the draft is empty again', E('GBAU.state.items.length') == n0, str(E('GBAU.state.items.length')))
        if 'arbeit' in SEC:
            # a ready garden: more to do, other works; the numbers follow the draft by themselves
            ids = J('GGFERTIG.liste.map(g => g.id)')
            E(f"GGFERTIG.zeige('{ids[1]}'); 0")
            warte("GGFERTIG.stand.gezeigt && !GGFERTIG.stand.laeuft", 150); steps(12)
            warte(f"Math.abs(GGPFLEGE.stand.R.woche - {r0}) > 0.01", 20)
            q = J(PAN); r1 = J("({ w: GGPFLEGE.stand.R.woche, h: GGPFLEGE.stand.R.h, ms: GGPFLEGE.stand.ms, A: GGPFLEGE.stand.R.A.map(a => [a.name, +a.h.toFixed(1)]) })")
            ck('with a ready garden the numbers follow', q and abs(r1['w'] - r0) > 0.01 and len(r1['A']) >= 8, json.dumps([q and q['zahl'], r1], ensure_ascii=False))
            print('note ms', r1['ms'], 'again', J("(() => { const t = performance.now(); GGPFLEGE.rechne(); return +(performance.now() - t).toFixed(1); })()"), flush=True)
            shot('3_fertig')
            E("GG.ansicht('plan')"); steps(12); shot('4_plan')
        pg.keyboard.press('Escape'); steps(2)
        ck('Esc closes it and the library is back', E("document.getElementById('ggpflege').hidden") and E("getComputedStyle(document.getElementById('ggbib')).display") != 'none')
        ok, r = lib.check_gl(pg)
        ck('no shader with too many textures, none broken', ok, json.dumps({k: r[k] for k in ('programs', 'maxFrag', 'bad', 'broken')}))
    except Exception as ex:
        ck('the test ran to its end', False, repr(ex)[:400])
    ck.errors(errs)
ck.done()
