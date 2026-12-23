# v25-pflege: „Pflege“ in the window „Werkzeuge“ (gg/gg_pflege.js, pflege/pf_*.js): nothing before it is opened; one large number, twelve months, the five largest
# works, in the library's place at Falko's window (1280 × 631); a month says what is done in it, a work what it comes from and „Woher?“ its page; the numbers follow
# the draft; Esc closes, the library is back. Pictures in out/natur_pflege/ for the eye.
#   bash tools/browser_lock.sh python3 viz3/test/run.py --port 9421 --serve natur_pflege
import sys, os, time, json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import lib

port = sys.argv[1]
OUT = lib.out('natur_pflege')
ck = lib.Checks('natur_pflege')

with lib.browser() as b:
    errs = []
    pg = lib.page(b, 1280, 631, errs, tier='mittel')
    E = pg.evaluate
    J = lambda js: json.loads(pg.evaluate('JSON.stringify(' + js + ')'))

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
    PAN = """(() => { const p = document.getElementById('ggpf'); if (!p || p.hidden) return null; const r = p.getBoundingClientRect(), t = q => (p.querySelector(q) || {}).textContent || '';
      return { zahl: t('.gg-pf-z b'), satz: t('.gg-pf-z small'), m: p.querySelectorAll('.gg-pf-m').length, a: [...p.querySelectorAll('.gg-pf-k b')].map(e => e.textContent),
        std: [...p.querySelectorAll('.gg-pf-k i')].map(e => e.textContent), box: [r.left, r.top, r.right, r.bottom].map(Math.round), roll: p.querySelector('.gg-pf-b').scrollWidth - p.querySelector('.gg-pf-b').clientWidth }; })()"""
    try:
        lib.boot(pg, port, '?gg&modus=garten&lage=echt&bauphase=0')
        E("localStorage.removeItem('pav-gbau-v1'); localStorage.removeItem('pav-vs-v1')")
        steps(10)
        ck('nothing before it is asked for', J("[!document.getElementById('ggpf'), !GGPFLEGE.stand.R]") == [True, True])
        lib.werkzeug(pg, 'pflege', 20000)
        steps(3)
        p = J(PAN)
        ck('today: one large number, twelve months, the five largest works, mowing first', p and p['zahl'].startswith('rund ') and 'Stunde' in p['zahl'] and p['m'] == 12 and len(p['a']) == 5 and p['a'][0] == 'Rasen mähen', json.dumps(p, ensure_ascii=False))
        ck('it stands in the library’s place, inside the window, nothing to scroll sideways', p['box'][0] >= 0 and p['box'][1] >= 60 and p['box'][3] <= 631 and p['roll'] <= 0 and E("getComputedStyle(document.getElementById('ggbib')).display") == 'none', json.dumps(p['box']))
        shot('1_heute')
        pg.click('#ggpf [data-monat="5"]', timeout=20000); steps(1)
        ck('a month says what is done in it', E("document.querySelector('#ggpf .gg-pf-mz').textContent").startswith('Juni: ') and E("document.querySelectorAll('#ggpf .gg-pf-mz li').length") >= 3, E("document.querySelector('#ggpf .gg-pf-mz').textContent"))
        pg.click('#ggpf [data-monat="5"]', timeout=20000); steps(1)
        pg.click('#ggpf [data-arbeit="rasen"]', timeout=20000); steps(1)
        pg.click('#ggpf .gg-pf-w summary', timeout=20000); steps(1)
        t = E("document.querySelector('#ggpf .gg-pf-d').textContent")
        ck('a work says what it comes from, „Woher?“ names the page', 'Rasen von heute' in t and 'Zeit für Grün' in t, t)
        shot('2_arbeit')
        r0 = J("GGPFLEGE.stand.R.woche")
        # a ready garden: more to do, other works; the numbers follow the draft by themselves
        ids = J('GGFERTIG.liste.map(g => g.id)')
        E(f"GGFERTIG.zeige('{ids[1]}'); 0")
        warte("GGFERTIG.stand.gezeigt && !GGFERTIG.stand.laeuft", 150); steps(12)
        warte(f"Math.abs(GGPFLEGE.stand.R.woche - {r0}) > 0.01", 20)
        q = J(PAN); r1 = J("({ w: GGPFLEGE.stand.R.woche, h: GGPFLEGE.stand.R.h, ms: GGPFLEGE.stand.ms, A: GGPFLEGE.stand.R.A.map(a => [a.name, +a.h.toFixed(1)]) })")
        ck('with a ready garden the numbers follow', q and abs(r1['w'] - r0) > 0.01 and len(r1['A']) >= 8, json.dumps([q and q['zahl'], r1], ensure_ascii=False))
        print('note ms', r1['ms'], flush=True)
        shot('3_fertig')
        E("GG.ansicht('plan')"); steps(12); shot('4_plan')
        pg.keyboard.press('Escape'); steps(2)
        ck('Esc closes it and the library is back', E("document.getElementById('ggpf').hidden") and E("getComputedStyle(document.getElementById('ggbib')).display") != 'none')
        ok, r = lib.check_gl(pg)
        ck('no shader with too many textures, none broken', ok, json.dumps({k: r[k] for k in ('programs', 'maxFrag', 'bad', 'broken')}))
    except Exception as ex:
        ck('the test ran to its end', False, repr(ex)[:400])
    ck.errors(errs)
ck.done()
