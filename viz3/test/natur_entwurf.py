# V56 (Falko, 28.12.2026, 0:41: „… anstatt ein Gesamtkonzept zu entwickeln und daraufhin diverse Gartendesigns zu entwerfen, die zum individuellen Grundstück passen“; 9:18: „… die sollen auch im
# Privatgartenprojekt zur Verfügung stehen“): the engine that draws whole gardens (src/entwurf/, grund/entwurf_ein.js) works on Falko's own plot, through gg/gg_ort.js
#   (always)  the first card of „Was ist neu?“ leads there
#   regal    a click on a template of the library (all of them: natur_vorlagen.py) draws it and lays it into a draft: inside the border, clear of the houses, no adviser warns, the hedge that is
#            there stays; one step of „Rückgängig“ takes it back; it is there again after a reload; with a wish all of them are drawn anew, each with its plan
#   zurueck  from one garden to the next: the head of the shelf is short, the cards stay in sight and do not jump; „Rückgängig“ while one is being drawn stops it, afterwards it brings back the
#            garden before; one with a tree of one's own in it is never given back; another draft chosen, renamed: the head speaks of what lies there
#   richtig  a tree of today put right, one that does not stand there, a shrub taken away: the plot is read anew, and the shelf draws anew for it
#   fenster  the window of wishes: an answer, a sign on the plan, „Warum so?“, a ready-made corner; the garden goes back into the 3D garden; what was said is there again after a reload
#   bash tools/browser_lock.sh python3 viz3/test/run.py --port 9356 --serve natur_entwurf[:regal|zurueck|richtig|fenster]
import sys, os, json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import lib
port = sys.argv[1]
ARG = [a for a in (sys.argv[2].split(',') if len(sys.argv) > 2 else []) if a] or ['regal', 'zurueck', 'richtig', 'nur', 'fenster']
OUT = lib.out('natur_entwurf'); ck = lib.Checks('natur_entwurf')
WARNT = "[...GBAU.warnings.filter(w => w.lvl === 'warn').map(w => w.k + ': ' + w.text), ...GPLAN.warnings.filter(w => w.level === 'warn').map(w => w.key + ': ' + w.text)]"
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
        lib.garten(pg, port, '?gg&lage=echt&modus=garten&bauphase=0'); ok = bis("!!(window.GG && GG.on && GPLAN.ready && window.ENTEIN)", 150); steps(4)
        E("document.querySelector('#ggneu:not([hidden])') && GGNEU.zu(); 0"); return ok
    fertig = lambda preise=True: bis("ENTEIN.stand.fertig" + (" && ENTEIN.stand.preise.every(p => p > 0)" if preise else ''), 240)
    def regal(): E("GG.bibliothek.zeige('ideen'); 0"); steps(4)
    KARTEN = """[...document.querySelectorAll('#ggbib .gg-card')].filter(k => k.querySelector('img[data-entein-b]')).map(k => ({ name: k.querySelector('b').textContent, t: k.innerText.replace(/\\s+/g, ' ').trim(), b: k.querySelector('img[data-entein-b]').naturalWidth }))"""
    ck('the garden stands', auf())
    # „Was ist neu?“ leads there
    E("SAVE.set('pav-gg-neu-v1', { v: 1, n: 'V43' }); GGNEU.zeige(); 0"); steps(3); lib.until(pg, "[...document.querySelectorAll('#ggneu img')].every(i => i.complete)", 60)
    ck('its picture stands among the news', J("(k => [k.querySelector('b').textContent, k.querySelector('img').naturalWidth > 200])([...document.querySelectorAll('#ggneu .gg-neu-e')].find(k => /Aufbau/.test(k.textContent)))") == ['Beim Aufbau zusehen', True]); lib.page_shot(pg, OUT, 'neu')
    pg.click('#ggneu .gg-neu-e:has-text("Aufbau")'); steps(3); ck('and leads to its clip', E("GGZEIG.offen && GGZEIG.S.id === 'bauen'"), str(E("[GGZEIG.offen, GGZEIG.S.id]"))); E("GGZEIG.zu(); GG.bibliothek.zeige('wege'); 0"); steps(2)
    # (V60: how the garden gets onto the phone – a code for its camera; the code itself is read in viz3/test/unit/handylink.test.mjs)
    E("GGHANDYLINK.zeige(); 0"); steps(2); r = J("(e => e && !e.hidden && [e.querySelectorAll('.hl-qr path').length, e.querySelector('.hl-a').textContent, e.querySelector('.hl-k').scrollHeight <= e.querySelector('.hl-k').clientHeight + 1])(document.getElementById('gghandy'))"); ck('the way onto the phone stands whole in the picture', r == [2, 'mynametouse.github.io/pavillon-ratscher/', True], str(r)); lib.page_shot(pg, OUT, 'handy')
    pg.keyboard.press('Escape'); steps(1); ck('Esc closes it, and only it', E("document.getElementById('gghandy').hidden && GG.on")); E("GG.bibliothek.zeige('dinge'); 0"); steps(3); ck('the shelf of things', E("GG.bibliothek.offen && GG.bibliothek.fachId === 'dinge'"), str(E("GG.bibliothek.fachId")))

    if 'regal' in ARG:
        p0 = J("GAME.R.info.programs.filter(p => !p.pavAnkunft).length"); regal(); fertig(False); pg.wait_for_timeout(300); steps(3); st = J('ENTEIN.stand')
        ck('the library is there, and nothing has been drawn yet', len(st['plaetze']) >= 14 and not st['karten'] and not st['laeuft'], json.dumps(st)[:300])
        ck('a switch stands there for the garden alone, and it is off', J("(b => b && [b.textContent, b.getAttribute('aria-pressed')])(document.querySelector('[data-entein=teil]'))") == ['Nur der Garten', 'false'])
        # (the pointer on a card: its garden is drawn ahead, the click finds it)
        pg.locator('#ggbib .gg-card').nth(1).hover(timeout=120000); ck('the pointer rests on a card: its garden is drawn ahead', bis("ENTEIN.stand.karten.length === 1 && ENTEIN.stand.karten[0] === ENTEIN.stand.plaetze[1]", 90), json.dumps(J('ENTEIN.stand.karten')))
        n0 = J("[GBAU.state.items.length, GPLAN.state.items.length]"); pg.locator('#ggbib .gg-card').first.click(timeout=120000)
        ok = bis("ENTEIN.stand.gezeigt && !ENTEIN.stand.wird && !GGIDEEN.laeuft && GBAU.state.items.length > 40", 200); steps(20); w = J(WARNT)
        ck('a click lays the garden, no adviser warns', ok and not w, json.dumps([J('ENTEIN.stand.gezeigt'), J('GBAU.state.items.length'), J('GPLAN.state.items.length'), w], ensure_ascii=False)[:700])
        # where it lies: every corner of every bed, lawn and way inside the border, no plant in a house
        r = J("""(() => { const P = GPLAN.site().boundary, F = GBFORM, aus = [], haus = []; for (const it of GBAU.state.items) { const f = it.o && it.o.f && it.o.f.p, L = f ? F.welt(it, f.map(p => [p[0], p[1]])) : [[it.x, it.y]];
          for (const q of L) if (F.abstand(P, q[0], q[1]) < -0.15) { aus.push(it.typ); break; } }
          for (const p of GPLAN.state.items) { if (F.abstand(P, p.x, p.y) < 0) aus.push(p.id); for (const h of GPLAN.site().buildings) if (F.drin(h.foot, p.x, p.y)) haus.push(p.id + ' ' + h.name); } return { aus, haus }; })()""")
        ck('all of it inside the border, nothing planted in a house', not r['aus'] and not r['haus'], json.dumps(r, ensure_ascii=False)[:400])
        b1 = J("GBAU.warnings.filter(w => w.k === 'strauch-heute').map(w => w.text)"); n1 = E("GBAU.state.items.reduce((n, i) => n + GBSTRAUCH.weg(i.id).length, 0)"); ck('the hedge that stands there stays, a few shrubs at most make room for a new one', n1 <= 6, json.dumps([n1, b1], ensure_ascii=False)[:300]) # (V64: the adviser says so at once, before only after the page was opened again)
        E("GGANSICHT.geh('vogel', { sofort: true, ganz: true }); 0"); steps(12); lib.settle_light(pg); lib.shot(pg, OUT, 'vogel'); E("GGANSICHT.geh('fuss', { sofort: true, x: 4, y: 3 }); GAME.view(7.4, 3.6, KERN.ground(7.4, 3.6) + 1.65, 205, -8, 66); 0"); steps(8); lib.settle_light(pg); lib.shot(pg, OUT, 'fuss')
        p1 = J("GAME.R.info.programs.filter(p => !p.pavAnkunft).length"); print('      programs', p0, p1, flush=True)
        L = J("GBAU.state.items.map(i => [i.typ, +i.x.toFixed(2), +i.y.toFixed(2)])"); E("GG.verlauf.zurueck(); 0"); steps(8)
        ck('one step back takes the whole garden away', J("[GBAU.state.items.length, GPLAN.state.items.length]") == n0 or J("GBAU.state.items.length") < 5, json.dumps([n0, J("[GBAU.state.items.length, GPLAN.state.items.length]")])); E("GG.verlauf.vor(); 0"); bis("GBAU.state.items.length > 40", 60); steps(8)
        pg.wait_for_timeout(1200); auf(); bis("GBAU.state.items.length > 40", 60); ck('after a reload it is there again', J("GBAU.state.items.map(i => [i.typ, +i.x.toFixed(2), +i.y.toFixed(2)])") == L, str(len(L)))

    if 'zurueck' in ARG:
        auf(); regal(); fertig(False)
        KOPF = "(k => k && [k.classList.contains('da'), Math.round(k.getBoundingClientRect().height)])(document.querySelector('#ggbib .gg-ideen-kopf'))"
        Z = "({ k: GBAU.state.entw.cur, n: GBAU.state.items.length, p: GPLAN.state.items.length, da: GGIDEEN.regal.gezeigt, satz: (document.querySelector('#ggbib .gg-entein .gg-fertig-hier b') || {}).textContent || '', an: [...document.querySelectorAll('#ggbib .gg-card.on b')].map(b => b.textContent), entw: GBAU.ALLE.filter(k => k === GBAU.state.entw.cur || GBAU.state.entw.rest[k] && GBAU.state.entw.rest[k].items.length) })"
        def lege(id, name):
            E(f"ENTEIN.zeige('{id}'); 0"); H = []
            for _ in range(1200):
                steps(2); H.append(J(KOPF)); pg.wait_for_timeout(120)
                if J(f"GGIDEEN.regal.gezeigt === {json.dumps(name)} && !ENTEIN.stand.wird && !document.querySelector('#ggbib .gg-card.wird')"): return True, H
            return False, H
        def geh(was): pg.click(f'#ggtop [data-gg={was}]', timeout=60000); pg.wait_for_timeout(500); steps(6); return J(Z)
        z0 = J(Z)
        # „Rückgängig“ between the click and the garden: it does not come
        E("ENTEIN.zeige('waldgarten'); 0"); wird = bis("document.querySelectorAll('#ggbib .gg-card.wird').length === 1", 6); r = geh('undo'); pg.wait_for_timeout(6000); steps(8); z = J(Z)
        ck('„Rückgängig“ while a garden is being drawn stops it, and it does not come after all', wird and r == z0 and z == z0 and J("document.querySelectorAll('#ggbib .gg-card.wird').length") == 0, json.dumps([wird, r, z], ensure_ascii=False))
        ok, H = lege('familiengarten', 'Familiengarten'); a = J(Z); h = J(KOPF)
        sicht = J("(b => [...document.querySelectorAll('#ggbib .gg-card')].filter(k => { const r = k.getBoundingClientRect(); return r.top >= b.top && r.bottom <= b.bottom; }).length)(document.getElementById('ggbib').getBoundingClientRect())"); lib.page_shot(pg, OUT, 'kopf')
        ck('a garden lies there: a short head, and the next cards are in sight under it', ok and h[0] and h[1] < 190 and sicht >= 2, json.dumps([h, sicht]))
        q = J("(q => q && [q.scrollWidth - q.clientWidth, q.querySelector('.gg-falt') && !q.querySelector('.gg-falt').open])(document.querySelector('#ggbib .gg-ideen-kopf'))"); ck('nothing in it is wider than the shelf, the rarer things are folded away', q == [0, True], json.dumps(q))
        pg.click('#ggbib [data-falt="ideen:mehr"] > summary'); steps(3); m = J("[...document.querySelectorAll('#ggbib [data-falt=\"ideen:mehr\"] button')].filter(b => b.getClientRects().length).map(b => b.textContent)")
        ck('unfolded: the seat, the colour of the houses, only the garden, what may change, the wishes', len(m) == 5 and m[2:] == ['Nur der Garten', 'Bestand darf sich ändern', 'Wünsche angeben'], json.dumps(m, ensure_ascii=False)); pg.click('#ggbib [data-falt="ideen:mehr"] > summary'); steps(3)
        ok, H = lege('haengematte', 'Hängemattengarten'); b1 = J(Z); hoehen = {x[1] for x in H if x}
        ck('the next one: its head is as high at every moment, the cards do not jump', ok and len(hoehen) <= 1 and all(x[0] for x in H if x), json.dumps(sorted(hoehen)))
        ck('the untouched one before gave its draft back', len(b1['entw']) == 1, json.dumps(b1, ensure_ascii=False))
        r = geh('undo'); ck('„Rückgängig“ brings back the garden that lay there before, the shelf says so', r == a and r['satz'] == 'Familiengarten' == r['da'] and r['an'] == ['Familiengarten'], json.dumps([a, r], ensure_ascii=False))
        r = geh('redo'); ck('„Wiederholen“ the next one again', r == b1 and r['satz'] == 'Hängemattengarten', json.dumps([b1, r], ensure_ascii=False))
        # a tree of one's own in it
        E("GPLAN.add(GPLAN.state.items[0].id, ...LAGE.nach(6, 14)); 0"); steps(4); mein = J(Z); ok, H = lege('kiesgarten', 'Kiesgarten'); r = J(Z)
        ck("with a tree of one's own in it a garden keeps its draft", ok and mein['p'] == b1['p'] + 1 and mein['k'] in r['entw'] and len(r['entw']) == 2, json.dumps([mein, r], ensure_ascii=False))
        E(f"GG.entwurf.zeige('{mein['k']}'); 0"); steps(6); r = J(Z); ck('that draft chosen again: the tree is there, and the head speaks of this garden', r['p'] == mein['p'] and r['satz'] == 'Hängemattengarten', json.dumps(r, ensure_ascii=False))
        E(f"GBAU.draftName('{mein['k']}', 'Mein Lieblingsgarten'); GG.neu(); 0"); steps(4); ck('renamed, too', J(Z)['satz'] == 'Hängemattengarten')
        E("while (GBAU.state.items.length) GBAU.remove(GBAU.state.items[0].id); GG.neu(); 0"); steps(4); ck('emptied: nothing is said to lie there any more', J(Z)['da'] is None and not J(KOPF)[0], json.dumps(J(Z), ensure_ascii=False))

    if 'richtig' in ARG:
        regal(); fertig(False); nr = J('ENTEIN.stand.nr')
        r = J("""(() => { const P = GPLAN.site().boundary, F = GBFORM, nah = (L, q, m = 0.6) => L.some(t => Math.hypot(t[0] - q[0], t[1] - q[1]) < m), o0 = GGIDEEN.ort(), gleich = GGIDEEN.ort() === o0;
          const i = SITE.trees.findIndex((t, k) => { const b = GBBEST.baum(k); return b && F.abstand(P, b.x, b.y) > 4 && nah(o0.trees, [b.x, b.y]); }), b = GBBEST.baum(i), alt = [b.x, b.y], neu = [b.x + 1.5, b.y + 1];
          GBBEST.baumOrt(i, { dx: 1.5, dy: 1 }); const o1 = GGIDEEN.ort(), zieht = [nah(o1.trees, neu), nah(o1.trees, alt)];
          GBBEST.baumFehlt(i, true); const o2 = GGIDEEN.ort(), fort = nah(o2.trees, neu); GBBEST.baumFehlt(i, false); GBBEST.baumOrt(i, null); const o3 = GGIDEEN.ort(), da = nah(o3.trees, alt);
          const S = STRAUCHREG.findIndex(s => F.abstand(P, s.x, s.y) > 0.3), idx = 2e6 + S;   // (gbau/gb_fernbaum_rein.js STRAUCH)
          GBBEST.baumFehlt(idx, true); const o4 = GGIDEEN.ort(), n4 = o4.things.length; GBBEST.baumFehlt(idx, false); const o5 = GGIDEEN.ort();
          return { i, S, gleich, zieht, fort, da, n: [o0.trees.length, o2.trees.length, o3.trees.length], straeucher: [o0.things.length, n4, o5.things.length] }; })()""")
        ck('nothing changed: the plot is the same one', r['gleich'], ''); ck('a tree put right stands there for the engine too, and no longer where it was', r['zieht'] == [True, False], json.dumps(r))
        ck('one that does not stand there is none, taken back it is one again', not r['fort'] and r['da'] and r['n'][1] == r['n'][0] - 1 and r['n'][2] == r['n'][0], json.dumps(r['n']))
        ck('a shrub taken away leaves its place free', r['straeucher'][1] < r['straeucher'][0] == r['straeucher'][2], json.dumps(r['straeucher']))
        E("GG.neu(); 0"); regal(); ck('the shelf draws its gardens anew for the plot as it is now', bis(f"ENTEIN.stand.nr > {nr}", 60), ''); fertig(False)

    # „Nur der Garten“ (Falko, 30.12.2026, 21:53): the yard at the gate stays as it is, all else is drawn anew for it
    if 'nur' in ARG:
        regal(); pg.locator('[data-entein=teil]').click(timeout=120000); da = fertig(); ck('one click, and all gardens are drawn for the garden alone', da and E("document.querySelector('[data-entein=teil]').getAttribute('aria-pressed')") == 'true', json.dumps(J('ENTEIN.stand'))[:300])
        pg.locator('#ggbib .gg-card').first.click(timeout=120000); ok = bis("ENTEIN.stand.gezeigt && !ENTEIN.stand.wird && !GGIDEEN.laeuft && GBAU.state.items.length > 30", 200); steps(20); w = J(WARNT); ck('one of them is laid, no adviser warns', ok and not w, json.dumps([J('ENTEIN.stand.gezeigt'), w], ensure_ascii=False)[:500])
        n = J("(() => { const g = GGIDEEN.ort().gate, nah = (x, y) => Math.hypot(x - g[0], y - g[1]) < 7; return [g, GBAU.state.items.filter(i => nah(i.x, i.y)).map(i => i.typ), GPLAN.state.items.filter(i => nah(i.x, i.y)).map(i => i.p)]; })()"); ck('nothing new stands in the yard at the gate', n[0] and not n[1] and not n[2], json.dumps(n))
        E("GGANSICHT.geh('vogel', { sofort: true, ganz: true }); 0"); steps(12); lib.settle_light(pg); lib.shot(pg, OUT, 'nur_vogel')
    if 'fenster' in ARG:
        regal(); pg.click('#ggbib [data-entein="alle"]', timeout=120000); pg.wait_for_selector('.entw-k', timeout=120000)
        t = E("document.querySelector('.entw').innerText"); ck('the window tells what it sees of this plot', 'Vom Haus geht es' in t and 'NaN' not in t and 'undefined' not in t, t[:300].replace('\n', ' | '))
        pg.click('[data-e=frage][data-id=haus]'); pg.wait_for_selector('[data-e=antwort][data-id=sauna]'); pg.click('[data-e=antwort][data-id=sauna]'); pg.wait_for_timeout(500); pg.screenshot(path=os.path.join(OUT, 'fenster.png'))
        ck('an answer is marked', E("document.querySelector('[data-e=antwort][data-id=sauna]').getAttribute('aria-pressed')") == 'true')
        pg.wait_for_function("document.querySelectorAll('.entw-k').length >= 4", timeout=180000); pg.click('.entw-k >> nth=1'); pg.wait_for_selector('.entw-plan svg', timeout=60000); name = E("document.querySelector('.entw-seite h2').textContent")
        ck('a garden opens large, with its reasons', E("document.querySelectorAll('.entw-w li').length") >= 6, name); pg.screenshot(path=os.path.join(OUT, 'garten.png'))
        pg.click('[data-e=reiter][data-id=ecken]'); pg.wait_for_selector('[data-e=ecke]', timeout=60000); ecke = E("document.querySelector('[data-e=ecke]').dataset.id"); pg.click('[data-e=ecke]'); pg.wait_for_selector('[data-e=eckeweg]', timeout=60000)
        pg.click('[data-e=legen]'); pg.wait_for_selector('.entw-plan', state='detached', timeout=60000); ok = bis("ENTEIN.stand.gezeigt && !ENTEIN.stand.wird && !GGIDEEN.laeuft && GBAU.state.items.length > 40", 200); steps(16); w = J(WARNT)
        ck(f'with a corner more ({ecke}) it lies in the 3D garden, no adviser warns', ok and not w, json.dumps([J('ENTEIN.stand.gezeigt'), J('GBAU.state.items.length'), w], ensure_ascii=False)[:600])
        ck('… the sauna somebody asked for is there', E("GBAU.state.items.some(it => /sauna/.test(it.typ))"), E("[...new Set(GBAU.state.items.map(it => it.typ))].join(' ')")[:300]); lib.shot(pg, OUT, 'mit_sauna')
        auf(); regal(); ck('after a reload the wish is still there', bis("(document.querySelector('[data-entein=alle]') || {}).textContent === 'Wünsche ändern'", 60))
        da = bis("ENTEIN.stand.nr > 0 && !ENTEIN.stand.laeuft && ENTEIN.stand.karten.length > 4 && ENTEIN.stand.preise.every(p => p > 0)", 400); steps(3); K = J(KARTEN)
        ck('with it the cards are drawn anew, each with its plan, its price and its hours', da and len(K) >= 5 and all(k['b'] > 0 and '€' in k['t'] and 'h Pflege' in k['t'] for k in K), ' | '.join(k['t'] for k in K)[:500]); lib.page_shot(pg, OUT, 'regal_wunsch')
    ck.errors(errs)
ck.done()
