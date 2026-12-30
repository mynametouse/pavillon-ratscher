# natur-ordnung (docs/features/natur-ordnung.md; Falko: „super einfach und effizient zu steuern und übersichtlich … ohne überladen zu wirken“, 15.12.2026; „versuche aber
# das Spiel nicht zu überladen“, 22.12.): the garden workplace in the window of his laptop, 1280 × 631.
#   regale     every shelf in this window: one row of eight signs, the groups of a long shelf as tiles that all fit without scrolling, a group open, a card in the hand
#   werkzeuge  the window „Werkzeuge“, a tool on and off, the way to a tool that needs another view
#   eig        the properties of a house, a drawn way, a lamp, a plant, a building of today: nothing to scroll where it can be avoided, the most used on top
#   fuss       on foot before a hammock with a tool on: hint, tools, quick bar, legend and panels each have their own place (picture of auge, 23.12.2026)
#   familie    one card per kind: its variants in place, one taken and set, another put in its place, one step back; a straight fence of an old draft (V26)
#   suche      everyday words, a slip of the finger, a tool
#   neu        „Was ist neu?“: six pictures, a click leads there, it does not come again
# Pictures in out/natur_ordnung/ (page_shot: optional on machines without a graphics card).
#   bash tools/browser_lock.sh python3 viz3/test/run.py --port 9231 --serve natur_ordnung
import sys, os, json, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import lib

port = sys.argv[1]
only = set((sys.argv[2] if len(sys.argv) > 2 else '').replace('+', ',').split(',')) - {''}
OUT = lib.out('natur_ordnung')
ck = lib.Checks('natur_ordnung')
W, H = 1280, 631

with lib.browser() as b:
    errs = []
    pg = lib.page(b, W, H, errs, tier='mittel')
    pg.set_default_timeout(120000)  # (a slow runner holds the page's frames back, above all right after the start)
    E = pg.evaluate
    J = lambda js: json.loads(pg.evaluate('JSON.stringify(' + js + ')'))

    def steps(n=4, dt=0.05):
        for _ in range(n):
            E(f"GAME.step({dt})")

    def raf(n=2):
        for _ in range(n):
            E("new Promise(r => requestAnimationFrame(() => r()))")

    def settle(n=4):
        steps(n); raf()

    def lande():
        settle(4)
        for _ in range(60):
            if not E("!!(window.GGANSICHT && GGANSICHT.fliegt) || !!document.body.dataset.ggFlug"): break
            settle(2)

    def bild(name):
        steps(3); raf(3); time.sleep(0.4); raf()
        lib.page_shot(pg, OUT, name)

    # a box wholly inside the window and inside its list
    E0 = """window.NO = {
      box: s => { const e = typeof s === 'string' ? document.querySelector(s) : s; if (!e || !e.getClientRects().length) return null; const r = e.getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom].map(v => Math.round(v * 10) / 10); },
      ganz: (e, l) => { const a = e.getBoundingClientRect(), b = l.getBoundingClientRect(); return e.getClientRects().length > 0 && a.top >= b.top - 1 && a.bottom <= b.bottom + 1 && a.left >= b.left - 1 && a.right <= b.right + 1; },
      regal: () => { const l = document.querySelector('#ggbib .gg-liste'), h = [...l.querySelectorAll('h5[data-gruppe]')].filter(e => e.getClientRects().length), c = [...l.querySelectorAll('.gg-card')].filter(e => e.getClientRects().length);
        return { fach: GG.bibliothek.fachId, gruppe: GG.bibliothek.gruppe, art: l.className, kacheln: h.map(e => [e.textContent, +e.dataset.n, NO.ganz(e, l), Math.round(e.offsetWidth), Math.round(e.offsetHeight), !!e.querySelector('.gg-gb *')]), karten: c.filter(e => NO.ganz(e, l)).length, alle: l.querySelectorAll('.gg-card').length, rollt: l.scrollHeight - l.clientHeight, hoch: l.clientHeight }; },
      rahmen: () => ({ sw: document.documentElement.scrollWidth - innerWidth, sh: document.documentElement.scrollHeight - innerHeight }),
    };"""

    def teil(name):
        ok = not only or name in only
        if ok: print('---', name, flush=True)
        return ok

    try:
        # (the welcome only where it is what is asked for: it waits for the end of the arrival and would come in the middle of another part)
        lib.boot(pg, port, '?modus=garten&gg=1&bauphase=0' + ('&neu=1' if not only or 'neu' in only else ''))
        E(E0)
        E("localStorage.removeItem('pav-gbau-v1'); localStorage.removeItem('pav-gg-regal-v1')")
        settle(8)
        pg.wait_for_function("GPLAN.ready", timeout=120000)
        lande()

        if teil('neu'):
            # (since V46 somebody who comes for the first time gets the introduction instead; it leads to these cards, and they count as seen)
            da = lib.until(pg, "window.GGEIN && GGEIN.offen", 60); settle(3); bild('00_einfuehrung')
            ck('the first start: the introduction opens, and no list of news over it', bool(da) and not E("(e => !!e && !e.hidden)(document.getElementById('ggneu'))"), str(da))
            pg.keyboard.press('Escape'); settle(3); ck('Esc closes it', not J("GGEIN.offen"))
            E("GGNEU.zeige(); 0"); settle(3); pg.click('#ggneu [data-neu=w]'); settle(3); da = True
            n = J("(() => { const e = document.getElementById('ggneu'); if (!e) return null; const k = e.querySelector('.gg-neu-k'), r = k.getBoundingClientRect(); return { titel: e.querySelector('h3').textContent, karten: [...e.querySelectorAll('.gg-neu-e')].map(c => [c.querySelector('b').textContent, c.querySelector('small').textContent, !!c.querySelector('img')]), passt: r.top >= 0 && r.bottom <= innerHeight && k.scrollHeight <= k.clientHeight + 2 }; })()")
            time.sleep(1.5); bild('00_neu')
            ck('„Was der Garten kann“: six things, each with a picture, a name and a sentence, in this window without scrolling', da and n and len(n['karten']) == 6 and all(c[0] and c[1] and c[2] for c in n['karten']) and n['passt'], json.dumps(n, ensure_ascii=False))
            ok = J("[...document.querySelectorAll('#ggneu img')].map(i => i.naturalWidth)")
            ck('all six pictures are there', len(ok) == 6 and all(w >= 200 for w in ok), json.dumps(ok))
            pg.click('#ggneu [data-neu="2"]'); settle(3)
            r = J("NO.regal()"); bild('00b_neu_wege')
            ck('a click leads there: the shelf „Wege“ with all its groups in sight – ways, beds, water, borders (v26-menue: four instead of nine)', E("document.getElementById('ggneu').hidden && GG.bibliothek.fachId === 'wege' && GG.bibliothek.gruppe === ''") and 'kacheln' in r['art'] and [k[0] for k in r['kacheln']] == ['Wege und Plätze', 'Beete und Wiesen', 'Teich und Bach', 'Zaun, Hecke, Mauer'] and all(k[2] for k in r['kacheln']), json.dumps(r, ensure_ascii=False)[:600])
            # who has seen it once is no newcomer any more: the news of this version, and from there on to what the garden can do
            E("GGNEU.zeige()"); settle(3); time.sleep(1.2); raf(); bild('01_neu_v26')
            n = J("({ v: GGNEU.VERSION, t: document.querySelector('#ggneu h3').textContent, k: [...document.querySelectorAll('#ggneu .gg-neu-e')].map(c => [c.querySelector('b').textContent, (c.querySelector('img') || {}).naturalWidth || (c.querySelector('svg image') ? 999 : 0)]), w: (document.querySelector('#ggneu [data-neu=w]') || {}).textContent })")
            ck('the second time: the news of this version, six things, each with a picture, and the way back to what the garden can do', n['t'] == 'Was ist neu?' and n['v'] >= 'V26' and len(n['k']) == 6 and all(k[1] >= 200 for k in n['k']) and bool(n['w']), json.dumps(n, ensure_ascii=False))
            ck('and it is kept: this version does not show it again', J("SAVE.get('pav-gg-neu-v1')") == {'v': 1, 'n': n['v']}, J("SAVE.get('pav-gg-neu-v1')"))
            pg.click('#ggneu [data-neu=w]'); settle(2)
            # a group opened by such a link is there for this once: another shelf and back shows all groups (one opened by hand stays, garten_klar)
            n3 = E("document.querySelector('#ggneu [data-neu=\"3\"] b').textContent"); pg.click('#ggneu [data-neu="3"]'); settle(3); l0 = J("[GG.bibliothek.fachId, GG.bibliothek.gruppe]")
            pg.click('#ggbib .gg-regale [data-fach=heute]'); settle(2); pg.click('#ggbib .gg-regale [data-fach=dinge]'); settle(3); l1 = J("[GG.bibliothek.fachId, GG.bibliothek.gruppe]")
            ck('its fourth picture opens the group it names („Licht am Abend“ the lights); another shelf and back, and „Dinge“ shows all its groups', n3 == 'Licht am Abend' and l0 == ['dinge', 'Licht'] and l1 == ['dinge', ''], json.dumps([n3, l0, l1], ensure_ascii=False))
        # (v26-menue: it comes once the pictures of the library are there – on a slow runner after the first click of the part that follows, run 51338712303)
        if 'neu' not in only and only: lib.until(pg, "document.getElementById('ggneu') && !document.getElementById('ggneu').hidden", 60)
        E("window.GGNEU && GGNEU.zu()"); settle(2)

        if teil('regale'):
            pg.click('#ggbib .gg-regale [data-fach=gaerten]'); settle(4); time.sleep(1.0); raf()
            r = J("NO.regal()"); top = J("NO.box('#ggbib .gg-card')"); li = J("NO.box('#ggbib .gg-liste')")
            bild('01_gaerten')
            ck('„Gärten“ first: the photos of the ready-made gardens stand high up, two rows of them in this window', r['fach'] == 'gaerten' and top and top[1] - li[1] <= 125 and r['karten'] >= 4, json.dumps([r['karten'], top, li]))
            tabs = J("[...document.querySelectorAll('#ggbib .gg-regale [data-fach]')].map(e => [e.textContent.trim(), Math.round(e.getBoundingClientRect().top), e.querySelector('span').scrollWidth <= e.querySelector('span').clientWidth + 1])")
            ck('eight shelves in one row, no word cut off', len(tabs) == 8 and len(set(t[1] for t in tabs)) == 1 and all(t[2] for t in tabs), json.dumps(tabs, ensure_ascii=False))
            for f in ('ecken', 'bauten', 'wege', 'pflanzen', 'dinge', 'heute'):
                pg.click(f'#ggbib .gg-regale [data-fach={f}]'); settle(3); time.sleep(0.8); raf()
                r = J("NO.regal()"); print('regal', f, json.dumps(r, ensure_ascii=False), flush=True)
                bild(f'02_{f}')
                if 'kacheln' in r['art']:
                    ck(f'{f}: all groups in sight at once, nothing to scroll, large enough to hit, each with a picture', r['rollt'] <= 2 and all(k[2] and k[3] >= 80 and k[4] >= 60 and k[5] for k in r['kacheln']), json.dumps(r['kacheln'], ensure_ascii=False))
                else:
                    ck(f'{f}: a short shelf shows its cards', r['karten'] >= 4, json.dumps(r, ensure_ascii=False)[:400])
            pg.click('#ggbib .gg-regale [data-fach=dinge]'); settle(2)
            pg.click('#ggbib [data-ort=drinnen]'); settle(3); time.sleep(0.6)
            r = J("NO.regal()"); bild('03_dinge_drinnen')
            ck('„Drinnen“: the kinds of furniture as tiles, all in sight', 'kacheln' in r['art'] and r['rollt'] <= 2 and all(k[2] for k in r['kacheln']), json.dumps(r['kacheln'], ensure_ascii=False))
            lib.regal(pg, 'dinge'); pg.click('#ggbib [data-ort=draussen]'); settle(2)
            lib.regal(pg, 'dinge', 'Licht'); settle(3); time.sleep(0.8); raf()
            r = J("NO.regal()"); bild('04_licht')
            ck('a tile opens its group: only its heading stands on top, five cards or more in sight', r['gruppe'] == 'Licht' and len(r['kacheln']) == 1 and r['karten'] >= 4, json.dumps(r, ensure_ascii=False)[:500])
            f = J("NO.rahmen()"); ck('the page itself never scrolls', f['sw'] <= 0 and f['sh'] <= 0, json.dumps(f))

        if teil('familie'):
            # v26-menue: one card per kind of thing. Its variants open in place, one of them is taken and set, and in its properties another takes its place
            lib.regal(pg, 'wege', 'Zaun, Hecke, Mauer'); settle(3); time.sleep(0.8); raf()
            n = J("[...document.querySelectorAll('#ggbib .gg-card')].filter(c => c.getClientRects().length).map(c => [c.querySelector('b').textContent, (c.querySelector('[data-arten]') || {}).textContent || ''])")
            bild('05_zaun')
            ck('one card „Zaun“ says how many kinds of it there are; the straight pieces of before are gone', sum(1 for q in n if q[0] == 'Zaun') == 1 and any(q[0] == 'Zaun' and 'Arten' in q[1] for q in n) and len(n) <= 14, json.dumps(n, ensure_ascii=False))
            n0 = len(n)
            pg.click('#ggbib .gg-card:has(b:text-is("Zaun")) [data-arten]'); settle(3)
            for _ in range(30):
                if E("[...document.querySelectorAll('#ggbib .gg-arten img')].filter(i => { const r = i.getBoundingClientRect(), l = document.querySelector('#ggbib .gg-liste').getBoundingClientRect(); return r.top < l.bottom; }).every(i => i.naturalWidth > 0)"): break
                time.sleep(0.5); raf()
            st = J("(e => e && ({ arten: [...e.querySelectorAll('.gg-art')].map(a => [a.querySelector('b').textContent, !!a.querySelector('img, svg'), (b => b.scrollWidth <= b.clientWidth + 1 && b.scrollHeight <= b.clientHeight + 1)(a.querySelector('b'))]), breit: e.scrollWidth <= e.clientWidth + 1, box: NO.box(e), liste: NO.box('#ggbib .gg-liste'), armiert: GG.armiert }))(document.querySelector('#ggbib .gg-arten'))")
            bild('05b_zaun_arten')
            ck('„13 Arten“ opens the strip right under the card: each kind with its picture and a short name that is not cut off, nothing is in the hand yet', st and len(st['arten']) >= 10 and all(a[1] and a[2] for a in st['arten']) and st['breit'] and not st['armiert']
               and st['box'][0] >= st['liste'][0] - 1 and st['box'][2] <= st['liste'][2] + 1 and E("[...document.querySelectorAll('#ggbib .gg-card')].filter(c => c.getClientRects().length).length") == n0, json.dumps(st, ensure_ascii=False))
            pg.keyboard.press('ArrowRight'); pg.keyboard.press('ArrowRight'); raf()
            f1 = E("(e => e && e.classList.contains('gg-art') ? e.querySelector('b').textContent : '')(document.activeElement)")
            pg.keyboard.press('Escape'); settle(2)
            ck('the arrow keys walk through it, Esc closes only the strip', bool(f1) and E("!document.querySelector('#ggbib .gg-arten') && GG.bibliothek.offen"), str(f1))
            lib.art(pg, 'Zaun', 'Lattenzaun'); settle(3); bild('05c_lattenzaun')
            a = J("[GG.armiert, document.querySelector('#ggbib .gg-card.on, #ggbib .gg-card[aria-pressed=true]') ? document.querySelector('#ggbib .gg-card.on, #ggbib .gg-card[aria-pressed=true]').textContent : '']")
            ck('a click on one takes it, and the card shows it from now on', a[0] and a[0]['id'].startswith('zaun-frei') and 'Latten' in a[1] and '€' in a[1], json.dumps(a, ensure_ascii=False))
            E("GG.arm(null)"); settle(2)
            # a bench set by hand, then another one in its place
            E("GG.ansicht('vogel', { ganz: true })"); lande()
            lib.regal(pg, 'dinge', 'Sitzen und Tische'); settle(3)
            lib.art(pg, 'Bank', 'Steinbank'); settle(3)
            P = J("""(() => { const L = [], r = document.querySelector('#stage canvas').getBoundingClientRect(), b = document.getElementById('ggbib').getBoundingClientRect();
              for (let x = b.right + 60; x < r.right - 60; x += 40) for (let y = r.top + 130; y < r.bottom - 150; y += 34) L.push([x, y]); return L; })()""")
            n1 = E("GBAU.state.items.length")
            # (a loose thing has no outline that turns green: click by click over the lawn until it stands)
            for q in P[len(P) // 3::5]:
                pg.mouse.move(q[0], q[1]); steps(2); pg.mouse.click(q[0], q[1]); settle(4)
                if E("GBAU.state.items.length") > n1: break
            E("GG.arm(null)"); settle(2)
            D = "(it => it && [it.id, it.typ, it.x, it.y, it.az, (it.o.moebel || []).map(m => m.d)])(GBAU.state.items[GBAU.state.items.length - 1])"
            d0 = J(D); E("GG.waehle('bau', GBAU.state.items[GBAU.state.items.length - 1].id)"); lande(); time.sleep(0.6); raf()
            r0 = J("[...document.querySelectorAll('#ggeig .gg-art')].map(b => [b.getAttribute('aria-label'), b.getAttribute('aria-pressed') === 'true'])"); bild('05d_ausfuehrung')
            ck('chosen, its properties show the same pictures under „Ausführung“, one row, its own marked, and how many there are', E("GBAU.state.items.length") == n1 + 1 and ['Steinbank', True] in r0 and sum(1 for q in r0 if q[1]) == 1 and len(r0) == 3
               and E("(document.querySelector('#ggeig [data-ausalle]') || {}).textContent || ''").endswith(' Arten')
               and E("[...document.querySelectorAll('#ggeig h5')].filter(h => h.textContent === 'Ausführung').length") == 1, json.dumps([d0, r0], ensure_ascii=False))
            pg.click('#ggeig .gg-art[aria-label="Gartenbank"]'); settle(5); d1 = J(D); bild('05e_getauscht')
            ck('a click puts the other one in its place: same spot, same direction, still chosen', d1[0] == d0[0] and d1[2:5] == d0[2:5] and d1 != d0 and J("GG.sel && GG.sel.id") == d0[0]
               and J("[...document.querySelectorAll('#ggeig .gg-art[aria-pressed=true]')].map(b => b.getAttribute('aria-label'))") == ['Gartenbank'], json.dumps([d0, d1], ensure_ascii=False))
            E("GG.waehle(null)"); settle(2); pg.keyboard.press('Control+z'); settle(4); d2 = J(D)
            ck('one step of „Rückgängig“ brings the first one back', d2 == d0, json.dumps([d0, d2], ensure_ascii=False))
            # a fence of the first time: on no shelf any more, but there, and one click makes it one that is drawn
            z = E("GBAU.add('lattenzaun', -3, -14, { az: 90, o: { w: 4 } })"); settle(3); E(f"GG.waehle('bau', {z})"); lande()
            pg.click('#ggeig [data-ausalle]'); settle(3); time.sleep(0.8); raf(); bild('05f_alter_zaun_arten'); n3 = E("document.querySelectorAll('#ggeig .gg-art').length")
            pg.click('#ggeig .gg-art[aria-label="Flechtzaun aus Weide"]'); settle(5)
            z1 = J(f"(it => it && [it.typ, it.x, it.y, it.az, !!it.o.f, it.o.zaun])(GBAU.state.items.find(i => i.id === {z}))"); bild('05g_alter_zaun')
            ck('a straight fence of an old draft becomes a drawn one of another kind, in the same place', n3 >= 10 and z1 and z1[0] == 'zaun-frei' and z1[4] and z1[5] == 'weidenzaun' and abs(z1[1] + 3) < 0.6 and abs(z1[2] + 14) < 0.6, json.dumps(z1, ensure_ascii=False))
            E("GG.waehle(null)"); settle(2)

        if teil('suche'):
            F = "({ karten: [...document.querySelectorAll('#ggbib .gg-card b')].map(b => b.textContent), tun: [...document.querySelectorAll('#ggbib [data-fund] b')].map(b => b.textContent), kopf: [...document.querySelectorAll('#ggbib .gg-liste h5')].map(h => h.textContent), satz: (document.querySelector('#ggbib .gg-liste p') || {}).textContent || '' })"
            R = {}
            for w in ('Hütte', 'baeume', 'klo', 'gemütlich abend', 'Gewachshuas', 'sonne', 'drucken'):
                pg.fill('#ggbib input', w); raf(3); R[w] = J(F); print('suche', w, json.dumps({k: v[:6] if isinstance(v, list) else v for k, v in R[w].items()}, ensure_ascii=False), flush=True)
            pg.fill('#ggbib input', 'laterne'); raf(3); time.sleep(0.8); bild('06_suche')
            ck('everyday words find what is meant: Hütte, baeume, gemütlich abend', 'Gartenlaube' in R['Hütte']['karten'] and len(R['baeume']['karten']) >= 5 and len(R['gemütlich abend']['karten']) >= 3)
            ck('a slip of the finger is understood and said', 'Gewächshaus' in R['Gewachshuas']['karten'] and 'Gemeint' in R['Gewachshuas']['satz'], json.dumps(R['Gewachshuas'], ensure_ascii=False)[:300])
            ck('tools and windows are found too: „sonne“ the sun map, „drucken“ the lists', 'Sonne und Platz: Sonne' in R['sonne']['tun'] and 'Plan & Listen' in R['drucken']['tun'], json.dumps([R['sonne']['tun'], R['drucken']['tun']], ensure_ascii=False))
            pg.fill('#ggbib input', ''); raf()

        if teil('werkzeuge'):
            pg.click('#ggtop [data-gg=werkzeuge]'); settle(3)
            w = J("(() => { const p = document.getElementById('ggpop'); return { r: NO.box(p), rollt: p.scrollHeight - p.clientHeight, was: [...p.querySelectorAll('.gg-fk')].map(b => { const s = b.querySelector('small') || b; return [b.dataset.w || b.dataset.knopf || b.dataset.gruppe, s.scrollWidth <= s.clientWidth + 1]; }) }; })()")
            bild('07_werkzeuge')
            ck('„Werkzeuge“ in this window: everything in sight, nothing to scroll', w['r'] and w['r'][3] <= H and w['rollt'] <= 2 and len(w['was']) >= 7, json.dumps(w))
            pg.click('#ggpop [data-w=luftbild]')
            da = lib.until(pg, "GG.ansichtNow() === 'plan' && GG.werkzeugAn('luftbild')", 60); lande()
            ck('a tool that needs the plan goes there by itself', da, J("[GG.ansichtNow(), GG.werkzeugAn('luftbild')]"))
            # (v26-praxis: what has a window of its own says there that it is on, and has its × there; under the picture stands only what has none)
            chip = J("[...document.querySelectorAll('#ggwerk button')].map(b => b.textContent)"); bild('08_luftbild')
            ck('a tool with a window has its × in the head, nothing stands under the picture', chip == [] and E("document.querySelector('#ggluft .gg-kopf-x').getClientRects().length > 0"), json.dumps(chip, ensure_ascii=False))
            pg.click('#ggluft .gg-kopf-x'); settle(4)
            ck('a click on it ends the tool', not E("GG.werkzeugAn('luftbild')") and E("document.getElementById('ggwerk').hidden"))
            lib.werkzeug(pg, 'messen'); settle(3); chip = J("[...document.querySelectorAll('#ggwerk button')].map(b => b.textContent)")
            ck('one without a window: while it is on its chip stands under the picture, and nothing else', chip == ['Messen'], json.dumps(chip, ensure_ascii=False))
            pg.click('#ggwerk [data-w=messen]'); settle(4)
            ck('a click on the chip ends it', not E("GG.werkzeugAn('messen')") and E("document.getElementById('ggwerk').hidden"))
            pg.click('#gghebel [data-v=vogel]'); lande()

        if teil('eig'):
            S = J("""(() => { const R = { haus: GBAU.add('laube', 1.4, -15.6, {}), weg: GBAU.add('weg-frei', -4, -20, {}), bank: GBAU.add('gartenbank', -3, -12, {}) };
              const p = GPLAN.data.db.list.find(q => q.schicht === 'baum'); R.baum = GPLAN.add(p.id, 9.5, -31); return R; })()""")
            settle(8); time.sleep(0.5)
            HOCH = "(e => ({ ch: e.clientHeight, sh: e.scrollHeight, max: innerHeight - 84, teile: [...e.querySelectorAll('section[data-teil]')].filter(s => s.getClientRects().length).map(s => [s.dataset.teil, Math.round(s.getBoundingClientRect().height), Math.round(s.getBoundingClientRect().width)]) }))(document.getElementById('ggeig'))"
            for name, js, frei in (('haus', f"GG.waehle('bau', {S['haus']})", True), ('weg', f"GG.waehle('bau', {S['weg']})", False), ('bank', f"GG.waehle('bau', {S['bank']})", True), ('baum', f"GG.waehle('pflanze', {S['baum']})", True), ('bungalow', "GG.waehle('bestand', 'bungalow')", False)):
                E(js); lande(); time.sleep(0.4); settle(3)
                h = J(HOCH); print('eig', name, json.dumps(h), flush=True); bild(f'09_eig_{name}')
                if frei: ck(f'{name}: its properties fit this window without scrolling', h['sh'] <= h['ch'] + 2, json.dumps(h))
            E(f"GG.waehle('bau', {S['haus']})"); lande()
            t = J(HOCH)['teile']; namen = [q[0] for q in t]
            schmal = [q[0] for q in t if q[2] < 160]
            ck('a house: size and turning come right after its name; what is folded stands two beside each other', namen[:2] == ['bau', 'bau-rest'] and all(k in schmal for k in ('stile', 'budget', 'bau-mehr', 'innen', 'projekt')), json.dumps(t))
            pg.click('#ggeig section[data-teil=stile] summary'); settle(3)
            br = J("NO.box('#ggeig section[data-teil=stile]')"); bild('10_eig_stil_offen')
            ck('a click opens one over the whole width', br and br[2] - br[0] > 250, json.dumps(br))
            pg.click('#ggeig section[data-teil=stile] summary'); settle(2)
            # on foot the quick bar is there, beside the open library in the Vogelblick it is not
            E("GG.waehle(null)"); settle(2)
            q0 = E("(e => !!e && !e.hidden)(document.querySelector('.gg-griff-schnell'))")
            pg.click('#ggbib [data-bib=zu]'); settle(4)
            q1 = E("(e => !!e && !e.hidden)(document.querySelector('.gg-griff-schnell'))"); bild('11_ohne_bibliothek')
            pg.click('#ggbib [data-bib=auf]'); settle(3)
            pg.keyboard.press('2'); settle(2); a = J("GG.armiert"); E("GG.arm(null)")
            ck('the quick bar only where the library is not; its keys work in both', q0 is False and q1 is True and bool(a), json.dumps([q0, q1, a]))

        if teil('fuss'):
            # the hammock alone on the lawn, one step before it, chosen, a tool on – the fullest the lower middle gets on foot
            hm = E("(() => { const m = GBINNEN.ding('haengematte').mass, r1 = v => Math.round(v * 10) / 10; return GBAU.add('ding', -4, -24, { az: 270, o: { w: r1(m[0] + 0.2), d: r1(m[2] + 0.2), h: r1(m[1]), moebel: [{ d: 'haengematte', x: 0, y: 0, az: 90 }] } }); })()")
            lib.until(pg, f"(i => i && i.da === i.n)(GGINNEN.info({hm}))", 60)
            E(f"GG.waehle('bau', {hm})"); settle(2)
            pg.click('#gghebel [data-v=fuss]'); lande()
            E(f"(() => {{ const L = GB3D.LIVE.get({hm}), n = GBINNEN.nutzenR(L.B.innen.raum, L.B.innen.liste)[0], a = GB3D.toSite(L.r, n.x, n.y), s = GB3D.toSite(L.r, n.x, n.y + 1.0), P = GAME.P; P.x = s[0]; P.y = s[1]; P.feet = KERN.ground(s[0], s[1]) || 0; P.yaw = P.body = Math.atan2(a[0] - s[0], a[1] - s[1]) * 180 / Math.PI; P.pitch = -14; }})()")
            E(f"GG.waehle('bau', {hm})"); settle(6)
            LIEGT = "(() => { const S = ['#ggtop', '#ggbib', '#ggeig', '#gghebel', '.gg-griff-schnell', '#ggwerk', '#gghin', '#actrow', '.gg-zonen-leg'], B = S.map(s => [s, NO.box(s)]).filter(q => q[1] && q[1][2] - q[1][0] > 4 && q[1][3] - q[1][1] > 4), X = []; for (let i = 0; i < B.length; i++) for (let j = i + 1; j < B.length; j++) { const a = B[i][1], b = B[j][1]; if (Math.min(a[2], b[2]) - Math.max(a[0], b[0]) > 1 && Math.min(a[3], b[3]) - Math.max(a[1], b[1]) > 1) X.push([B[i][0], B[j][0]]); } return { B: Object.fromEntries(B), X }; })()"
            bild('12_zu_fuss')
            o = J(LIEGT); print('fuss', json.dumps(o), flush=True)
            # (V65: on foot the small bar beside the thing is enough, its window comes with „Mehr“)
            ck('on foot before the hammock nothing lies on anything: panels, lever, quick bar and „Hinlegen · E“', not o['X'] and all(k in o['B'] for k in ('#ggtop', '#ggbib', '#gghebel', '.gg-griff-schnell', '#actrow')), json.dumps(o))
            # a tool on: its chip has a place of its own as well (natur-verweilen, 23.12.2026: on foot the place finder colours the ground and shows its chip
            # and legend only while something is in the hand – so the measuring tape is the tool here)
            E("document.exitPointerLock && document.exitPointerLock()"); settle(2)
            lib.werkzeug(pg, 'messen'); lib.until(pg, "GG.werkzeugAn('messen')", 20); settle(6)
            bild('13_zu_fuss_messen')
            o = J(LIEGT); print('fuss messen', json.dumps(o), flush=True)
            ck('… and with the measuring tape on: its chip and the hint lie on nothing either', not o['X'] and '#ggwerk' in o['B'], json.dumps(o))
            if E("GG.werkzeugAn('messen')"): lib.werkzeug(pg, 'messen')
            E("GG.waehle(null)"); pg.click('#gghebel [data-v=vogel]'); lande()
        ck.errors([e for e in errs if '404' not in e])
    except Exception as e:
        import traceback; traceback.print_exc()
        ck('the test ran through', False, repr(e)[:400])
        bild('99_fehler')
    ck.done()
