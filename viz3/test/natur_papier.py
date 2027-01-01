# V59 (Falko, 29.12.2026, 23:34: „Werde besser! Baue alles besser“; 30.12.2026, 0:47: „Gib mir den Link zum neuen Werkstattfilm“): Falko's own garden goes on paper as an office for gardens hands it
# over (gg/gg_papier*.js, docs/features/papier.md), and an address begins with the film of the boards (gg/gg_fertigung_link.js)
#   mappe   a template laid, „Plan & Listen“ → „Gartenplan drucken“: sheets of A4 in a window of their own, nothing runs out of one, the idea, the timetable and the year among them; again after a
#           reload; an empty draft gives a sheet to draw into
#   link    ?bretter=klein: the film begins by itself, with that board out of whole panels; no window stands before it; what is set in „Alle Zahlen“ stays; ?bretter=gross&platte=heute the old way
#   bash tools/browser_lock.sh python3 viz3/test/run.py --port 9356 --serve natur_papier[:mappe|link]
import sys, os, json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import lib
port = sys.argv[1]
ARG = [a for a in (sys.argv[2].split(',') if len(sys.argv) > 2 else []) if a] or ['mappe', 'link']
OUT = lib.out('natur_papier'); ck = lib.Checks('natur_papier')
with lib.browser() as b:
    errs = []; pg = lib.page(b, 1280, 631, errs, tier='schnell'); E = pg.evaluate
    J = lambda js: json.loads(E('JSON.stringify(' + js + ')') or 'null')
    def steps(n=4, dt=0.05): E(f"(() => {{ for (let i = 0; i < {n}; i++) GAME.step({dt}); }})()")
    def bis(js, sek=120):
        for _ in range(int(sek / 0.2)):
            if J(js): return True
            pg.wait_for_timeout(200); steps(2)
        return False
    def auf():
        lib.garten(pg, port, '?gg&lage=echt&modus=garten&bauphase=0'); ok = bis("!!(window.GG && GG.on && GPLAN.ready && window.ENTEIN && window.GGPAPIER)", 150); steps(4)
        E("document.querySelector('#ggneu:not([hidden])') && GGNEU.zu(); 0"); return ok
    # the button in „Plan & Listen“ → the window with all of its sheets
    def drucke():
        n0 = E("GGPAPIER.S.fertig"); E("document.querySelector('#ggpop [data-akt=gartenplan]') || GG.tue('listen'); 0"); steps(3)
        with pg.context.expect_page(timeout=60000) as neu: pg.click('#ggpop [data-akt="gartenplan"]', timeout=60000)
        w = neu.value
        for _ in range(700):
            if E("GGPAPIER.S.fertig") > n0: break
            pg.wait_for_timeout(500)
        w.wait_for_timeout(300); return w
    if 'mappe' in ARG:
        ck('the garden stands', auf())
        E("GG.bibliothek.zeige('ideen'); 0"); steps(4); pg.click('#ggbib .gg-card:has-text("Naturgarten")', timeout=60000)
        ok = bis("ENTEIN.stand.gezeigt === 'naturgarten' && !ENTEIN.stand.wird && !GGIDEEN.laeuft && GBAU.state.items.length > 40", 240); steps(10)
        ck('a template lies in the draft', ok, str(J('[ENTEIN.stand.gezeigt, GBAU.state.items.length]')))
        w = drucke(); w.screenshot(path=os.path.join(OUT, 'mappe.png')); t = w.evaluate("document.body.innerText")
        r = json.loads(w.evaluate("""JSON.stringify((() => { const B = [...document.querySelectorAll('.blatt')]; return { n: B.length, titel: B.map(b => (b.querySelector('h2') || b.querySelector('h1') || {}).textContent || ''),
          ueber: B.filter(b => { const i = b.querySelector('.inhalt'); return i.scrollHeight > i.clientHeight + 2 || i.scrollWidth > i.clientWidth + 2; }).map(b => b.dataset.titel || (b.querySelector('h2') || {}).textContent), bilder: [...document.querySelectorAll('img')].filter(i => i.naturalWidth > 300).length,
          fluss: document.querySelectorAll('.fluss').length, schritte: [...document.querySelectorAll('.zeit tbody tr')].map(z => z.querySelector('b:not(.sch)').textContent), balken: document.querySelectorAll('.zeit .gp-zeit rect[fill="#4f7a45"]').length }; })())"""))
        ab = next((r['titel'].index('Bauten, Wege und Flächen') - i for i, q in enumerate(r['titel']) if q.startswith('Abstecken')), 0)  # (the sheets for staking out, docs/planer/absteckplan.md)
        ck('ten sheets or so, with pictures, none runs over; up to four more to stake it all out by', 9 <= r['n'] - ab <= 16 and 2 <= ab <= 4 and not r['ueber'] and not r['fluss'] and r['bilder'] >= 4, json.dumps(r, ensure_ascii=False)[:700])
        ck('the plan, the idea, the timetable, the plants of every bed, the list to order, the year', all(q in t for q in ('Der Plan', 'Die Idee', 'So entsteht der Garten', 'Vor dem ersten Spatenstich', 'So wird jedes Beet bepflanzt', 'Material zum Bestellen', 'Das Jahr im Garten')), t[:300])
        ck('the steps in the order of the trade, each with its time', r['schritte'][0] == 'Wege, Plätze und Mauern' and 'Rasen und Wiese' in r['schritte'] and r['balken'] >= len(r['schritte']) and 'Vorher bestellen' in t and 'Zu zweit an vier Samstagen' in t, json.dumps(r['schritte'], ensure_ascii=False))
        ck('plants by name, not by the pot', 'Echinacea purpurea' in t and '9-cm-Topf (6 bis 8' not in t, '')
        ck('no hole in it', not any(q in t for q in ('undefined', 'NaN', '[object')), ''); w.close()
        pg.keyboard.press('Escape'); steps(2); pg.wait_for_timeout(1500); auf(); bis("GBAU.state.items.length > 40", 60)
        ck('after a reload it still knows why', J("(w => w && w.name === 'Naturgarten' && w.warum.length > 4 && w.warum.every(q => q.was && q.satz))(ENTEIN.worte('Naturgarten'))") and 'Die Idee' in E("GGPAPIER.html()"), '')
        r = J("(() => { const k = GBAU.ALLE.find(k => !GBAU.draftUsed(k)); GBAU.draft(k); return [k, GBAU.state.items.length]; })()"); steps(6)
        t = E("GGPAPIER.html().replace(/<style>[\\s\\S]*?<\\/style>/, '')"); ck('an empty draft: a sheet to draw into, no timetable', r[1] == 0 and 'noch nichts geplant' in t and 'So entsteht der Garten' not in t and 'Das Jahr im Garten' not in t, str(r))
    if 'link' in ARG:
        for q, l, ganz in (('?gg&bretter=klein', 300, True), ('?gg&bretter=gross&platte=heute', 498, False)):
            lib.garten(pg, port, q + '&lage=echt&bauphase=0'); ok = bis("!!(window.GGFLINK && GGFLINK.S.los && window.GGFBLOCK && GGFBLOCK.S.an && GGFBLOCK.S.A && !GGFBLOCK.S.bau)", 200); steps(6)
            r = J("({ l: (GGFBLOCK.S.B || {}).l, ganz: !!GGFBLOCK.S.A && GGFBLOCK.S.A.schritte.some(s => /^scheibeteilen/.test(s.id)), neu: !!document.querySelector('#ggneu:not([hidden])'), ein: !!(window.GGEIN && GGEIN.offen), Z: GGFKETTE.Z.platte })")
            ck(f'{q}: the film begins by itself, nothing before it', ok and not r['neu'] and not r['ein'] and abs((r['l'] or 0) - l) <= 5, json.dumps(r)); ck('… with the panels it asks for, one’s own settings as they were', r['ganz'] == ganz and r['Z'] != 'ganz', json.dumps(r))
            lib.settle_light(pg); lib.page_shot(pg, OUT, 'link_' + str(l))
    ck.errors(errs)
ck.done()
