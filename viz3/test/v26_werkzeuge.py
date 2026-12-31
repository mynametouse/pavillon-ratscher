# v26-praxis: ten tools instead of twenty (gg/gg_ordnung.js WERKZEUG and REITER, gg/gg_reiter.js) on a laptop, 1280 × 631, with the real mouse:
#   the window „Werkzeuge“ shows nine names in three columns, the parts of a tool under it, nothing cut off · every tool with parts: its name opens the part shown last, a click on
#   a tab changes to the neighbour, one window at a time, the same head and × , the same place and size · Esc closes · every name of before still leads there (GG.tue) · the search
#   finds the words of before · „Heute“ and the key V · „Arbeiten“: a month by a click · „Plan & Listen“ leads to „Gartenjahr“ and has no calendar of its own.
# What needs no page is tested without one: viz3/test/unit/v26_werkzeuge.test.mjs. That no window lies on another: natur_menue:fenster.
#   bash tools/browser_lock.sh python3 viz3/test/run.py --port 9242 --serve v26_werkzeuge
# Pictures in out/v26_werkzeuge/.
import sys, os, json, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import lib

port = sys.argv[1]
OUT = lib.out('v26_werkzeuge')
ck = lib.Checks('v26_werkzeuge')
W, H = 1280, 631
EL = {'entwurf': 'ggreiter', 'vorher': 'ggreiter', 'luftbild': 'ggluft', 'gaeste': 'gggaeste', 'sonne': 'ggsonne', 'zonen': 'ggreiter', 'pfade': 'ggpfade', 'bluete': 'ggbluete', 'arbeiten': 'ggarbeiten',
      'ernte': 'ggernte', 'wochenende': 'ggwochenende', 'projekte': 'ggproj', 'tagebuch': 'ggtb', 'pflege': 'ggpflege', 'versorgung': 'ggvs', 'fertigung': 'ggwb', 'jahre': 'ggjahre',
      'miteinander': 'ggwaldgarten', 'essen': 'ggwaldgarten', 'tiere': 'ggwaldgarten', 'aufbau': 'ggwaldgarten'}  # (v27-fenster: „Waldgarten“, one window for its four tabs)
# the head of every window that can be seen: its name, its tabs, its ×, where the window stands; what sticks out of the head
KOPF = """(() => { const L = []; for (const id of %s) { const e = document.getElementById(id); if (!e || e.hidden || !e.getClientRects().length) continue;
  const k = e.querySelector('.gg-kopf, .gg-tb-kopf'), r = e.getBoundingClientRect(), q = k && k.getBoundingClientRect(), x = k && k.querySelector('.gg-kopf-x, .gg-tb-x'), xr = x && x.getBoundingClientRect();
  if (!k) { L.push({ id, kopf: null }); continue; }
  const T = [...k.querySelectorAll('[data-reiter]')], raus = [...k.children].filter(c => { const c_ = c.getBoundingClientRect(); return c_.width && (c_.right > q.right + 1 || c_.left < q.left - 1); }).map(c => c.className || c.tagName);
  L.push({ id, name: k.querySelector('b').textContent, reiter: T.map(t => t.textContent), an: T.filter(t => t.getAttribute('aria-selected') === 'true').map(t => t.dataset.reiter), x: !!xr && xr.width > 20 && xr.right <= r.right + 1 && xr.top >= r.top - 1,
    zeilen: Math.round(q.height), schrift: getComputedStyle(k.querySelector('b')).fontSize, wo: [r.left, r.top, r.right, r.bottom].map(Math.round), raus, breit: e.scrollWidth <= e.clientWidth + 1 }); } return L; })()""" % json.dumps(sorted(set(EL.values())))

with lib.browser() as b:
    errs = []
    pg = lib.page(b, W, H, errs, tier='mittel')
    E = pg.evaluate
    J = lambda js: json.loads(pg.evaluate('JSON.stringify(' + js + ')'))

    def steps(n=4, dt=0.05):
        for _ in range(n):
            E(f"GAME.step({dt})")

    def raf(n=3):
        for _ in range(n):
            E("new Promise(r => requestAnimationFrame(() => r()))")

    def ruhe(n=4):
        steps(n); raf(); time.sleep(0.15); raf()

    def lande():
        ruhe()
        for _ in range(60):
            if not E("!!(window.GGANSICHT && GGANSICHT.fliegt) || !!document.body.dataset.ggFlug"): break
            steps(2); raf(1)
        ruhe(2)

    def bild(name):
        steps(2); raf()
        lib.page_shot(pg, OUT, name)

    def frei():
        E("GGNUR.setze(false); GG.arm(null); GG.waehle(null)")
        for _ in range(8):
            if not J("GGFENSTER.offen().map(w => w.id)") and not E("!!(window.GGTAGEBUCH && GGTAGEBUCH.an)"): break
            pg.keyboard.press('Escape'); ruhe(2)
        E("GG.funktionen().forEach(f => { if (GG.werkzeugAn(f.id)) f.tu(); })")
        if E("GG.ansichtNow() !== 'vogel'"): E("GG.ansicht('vogel', { ganz: true })")
        lande()

    def menue():
        if E("GG.fenster !== 'werkzeuge'"): pg.click('#ggtop [data-gg=werkzeuge]'); ruhe(2)

    try:
        lib.boot(pg, port, '?modus=garten&gg=1&bauphase=0')
        E("['pav-gbau-v1', 'pav-gg-reiter-v1', 'pav-gg-woche-v1'].forEach(k => localStorage.removeItem(k))")
        E("if (!DN.active) GAME.setMode('auto'); CLOCK.t = Math.floor(CLOCK.t / 1440) * 1440 + 13 * 60; CLOCK.setRate && CLOCK.setRate('stop'); DN.update(true)")
        lib.settle_light(pg)
        steps(12); raf()
        E("GBAU.add('schuppen', 4, -30, { az: 180 }); GBAU.add('gartenbank', -6, -26, { az: 0 }); ['apfel-topaz', 'tomate', 'hainbuche'].forEach((p, i) => GPLAN.add(p, 5 + 2 * i, -21)); GG.waehle(null)")
        lande()

        # ---- the window
        menue()
        w = J("""(() => { const e = document.getElementById('ggpop'), r = e.getBoundingClientRect(), Z = [...e.querySelectorAll('.gg-fk')], T = [...e.querySelectorAll('.gg-wzt .gg-chip')], R = q => q.getBoundingClientRect();
          return { namen: Z.map(z => z.querySelector('b').textContent), spalten: [...e.querySelectorAll('.gg-wz h5')].map(h => h.textContent), teile: T.map(t => t.textContent), wo: [r.left, r.top, r.right, r.bottom].map(Math.round), rollt: e.scrollHeight > e.clientHeight + 1,
            raus: [...Z, ...T].filter(q => R(q).right > r.right || R(q).bottom > r.bottom || q.scrollWidth > q.clientWidth + 1).map(q => q.textContent), hoch: T.map(t => Math.round(R(t).height)) }; })()""")
        bild('01_werkzeuge')
        ck('nine names in three columns (V52: the workshop has its door at the top), the parts below their tool, nothing cut off and nothing to roll', len(w['namen']) == 9 and len(set(w['namen'])) == 9 and 'Werkstatt' not in w['namen'] and w['spalten'] == ['Ansehen', 'Prüfen', 'Machen'] and len(w['teile']) == 23
           and not w['raus'] and not w['rollt'] and w['wo'][3] < H - 60, json.dumps(w, ensure_ascii=False)[:700])
        pg.keyboard.press('Escape'); ruhe(2)

        # ---- every tool with parts: by its name, then from tab to tab
        rot, koepfe, stellen = [], [], {}
        for g, T in J("Object.entries(GGORD.WERKZEUG).filter(([, w]) => w.teile).map(([id, w]) => [id, w.teile.filter(k => !GGORD.REITER[k].ohne)])"):
            frei(); menue()
            pg.click(f'#ggpop [data-gruppe="{g}"]'); lande()
            K = J(KOPF)
            if len(K) != 1: rot.append([g, 'opens', [k['id'] for k in K]]); continue
            if len(T) > 1:
                erst = K[0]['an'][0] if K[0].get('an') else None
                for t in [x for x in T if x != erst] + [erst]:
                    try:
                        pg.click(f'#{K[0]["id"]} [data-reiter="{t}"]', timeout=8000)
                    except Exception as ex:
                        rot.append([g, t, 'no click', repr(ex)[:90]]); continue
                    lande(); K = J(KOPF)
                    if [k['id'] for k in K] != [EL[t]]: rot.append([g, t, 'shows', [k['id'] for k in K]]); K = K or [{'id': EL[t]}]; continue
                    k = K[0]; koepfe.append(k); stellen.setdefault(g, {})[t] = k['wo']
                    if k['an'] != [t]: rot.append([g, t, 'marked', k['an']])
                    bild(f'1_{g}_{t}')
            else:
                koepfe += K; bild(f'1_{g}')
            n = 0
            while n < 4 and J(KOPF): pg.keyboard.press('Escape'); n += 1; lande()
            if J(KOPF) or n > 2 or E("!!HUD.open"): rot.append([g, 'Esc', n]); E("HUD.setMenu && HUD.setMenu(false)")
        # V52 (Falko, 27.12.2026: „Dann habe ich aber auch nochmal bei Werkzeuge, wo diese ganzen anderen Modi stehen … das ist ziemlich durcheinander“): the workshop has one door, at the
        # top beside „Garten“; the search still finds it by the words of before
        frei(); menue(); n = E("document.querySelectorAll('#ggpop [data-w=\"fertigung\"], #ggpop [data-gruppe=\"fertigung\"]').length"); such = J("GG.funktionen().filter(f => /stirnholzbretter/.test(f.such || '')).map(f => f.name)"); pg.keyboard.press('Escape'); lande()
        if n or such != ['Werkstatt']: rot.append(['fertigung', n, such])
        ck('a click on the name opens a tool, on a tab its neighbour; one window at a time, the tab marked, Esc closes', not rot, json.dumps(rot, ensure_ascii=False)[:900])
        for g, s in stellen.items(): print('places', g, json.dumps(s), flush=True)
        schief = [[k['id'], k.get('raus'), k.get('zeilen'), k.get('schrift')] for k in koepfe if k['id'] != 'ggtb' and (not k.get('x') or k.get('raus') or k.get('zeilen', 0) > 60 or k.get('schrift') != '16px')]
        ck('the same head everywhere: name and tabs in one line, the × inside, nothing sticks out', len(koepfe) >= 15 and not schief, json.dumps([len(koepfe), schief], ensure_ascii=False)[:700])
        # (the aerial photo has its tools below its head and the diary the whole screen: they are larger)
        ungleich = [[g, s] for g, s in stellen.items() if len({tuple(v[:2] if g in ('platz', 'vergleichen') else v) for t, v in s.items() if t not in ('luftbild', 'tagebuch')}) > 1]
        ck('the parts of a tool stand at one place, of one size', not ungleich, json.dumps(ungleich)[:600])

        # ---- the last tab
        frei(); E("GG.tue('gartenjahr')"); lande(); pg.click('#ggbluete [data-reiter="ernte"], #ggarbeiten [data-reiter="ernte"], #ggernte [data-reiter="ernte"]'); lande()
        pg.keyboard.press('Escape'); lande(); menue(); pg.click('#ggpop [data-gruppe="gartenjahr"]'); lande()
        ck('the name of a tool opens the tab one looked at last', [k['id'] for k in J(KOPF)] == ['ggernte'], json.dumps([k['id'] for k in J(KOPF)]))
        pg.focus('#ggernte [data-reiter="ernte"]'); pg.keyboard.press('ArrowLeft'); lande()
        ck('the arrow keys go from tab to tab and stay on them', [k['id'] for k in J(KOPF)] == ['ggarbeiten'] and E("document.activeElement.dataset.reiter") == 'arbeiten', json.dumps([J("document.activeElement.dataset"), [k['id'] for k in J(KOPF)]]))

        # ---- „Arbeiten“
        a = J("""(() => { const e = document.getElementById('ggarbeiten'); return { m: GGARBEITEN.zustand().m, chips: e.querySelectorAll('[data-kalmon]').length, spalten: [...e.querySelectorAll('h5')].map(h => h.textContent), satz: e.querySelector('.gg-kopf-s').textContent, n: e.querySelectorAll('li').length }; })()""")
        pg.click('#ggarbeiten [data-kalmon="10"]'); ruhe(2)
        o = J("""(() => { const e = document.getElementById('ggarbeiten'); return { m: GGARBEITEN.zustand().m, satz: e.querySelector('.gg-kopf-s').textContent, text: [...e.querySelectorAll('.gg-er-t')].map(t => t.textContent.slice(0, 160)) }; })()""")
        bild('2_arbeiten_oktober')
        ck('„Arbeiten“: twelve months, four columns, October says what the garden and what the planned plants ask for', a['chips'] == 12 and len(a['spalten']) == 4 and a['n'] >= 3 and o['m'] == 10 and o['satz'].startswith('Oktober') and 'Topaz' in ' '.join(o['text']),
           json.dumps([a, o], ensure_ascii=False)[:700])

        # ---- every name of before
        frei(); weg = []
        for i in ('rundgang', 'vorher', 'jahre', 'bluete', 'verweilen', 'musik', 'gaeste', 'messen', 'zonen', 'sonne', 'pfade', 'luftbild', 'projekte', 'wochenende', 'versorgung', 'pflege', 'ernte', 'fertigung', 'tagebuch', 'miteinander', 'essen', 'tiere', 'aufbau'):
            E(f"GG.tue('{i}')"); lande()
            if not E(f"GG.werkzeugAn('{i}')"): weg.append(i)
            E("GGWB.an && GGWB.zu(); 0"); frei()
        ck('every name of before still leads there', not weg, json.dumps(weg))

        # ---- „Heute“: one click, the key V, the panel says where one is
        menue(); pg.click('#ggpop [data-knopf="vorher"]'); lande(); h1 = J("({ k: %s, v: GGANSICHT.vorherAn, chip: !document.getElementById('ggwerk').hidden })" % KOPF); bild('3_heute')
        pg.keyboard.press('v'); lande(); h2 = J("({ k: %s, v: GGANSICHT.vorherAn })" % KOPF)
        pg.keyboard.press('Escape'); lande(); h3 = J("({ k: %s, v: GGANSICHT.vorherAn })" % KOPF)
        pg.keyboard.press('v'); lande(); h4 = J("({ k: %s, v: GGANSICHT.vorherAn, chip: document.getElementById('ggwerk').textContent })" % KOPF); pg.keyboard.press('v'); lande()
        ck('„Heute“: a click shows the garden of today, V changes to and fro and the tab with it, Esc ends it; without the panel V alone leaves a small chip',
           h1['v'] and h1['k'][0]['an'] == ['vorher'] and not h1['chip'] and not h2['v'] and h2['k'][0]['an'] == ['entwurf'] and not h3['k'] and not h3['v'] and h4['v'] and not h4['k'] and 'Garten von heute' in h4['chip'],
           json.dumps([h1, h2, h3, h4], ensure_ascii=False)[:800])

        # ---- „Was ist neu?“ leads to the window „Werkzeuge“ the same way
        frei(); E("GG.tue('werkzeuge')"); raf(); w1 = E("GG.fenster"); pg.keyboard.press('Escape'); raf()
        ck('the windows of the bar open by their name too, Esc closes them', w1 == 'werkzeuge' and not E("GG.fenster"), json.dumps(w1))

        # ---- the search, the lists
        frei()
        S = {}
        for q in ('Blühkalender', 'Platz-Finder', 'Vorher', 'Tagebuch', 'Radio'):
            pg.fill('#ggbib input[type="search"], #ggbib input', q); ruhe(3)
            S[q] = J("[...document.querySelectorAll('#ggbib .gg-fund .gg-fk b')].map(b => b.textContent)")
        bild('4_suche'); pg.fill('#ggbib input[type="search"], #ggbib input', ''); ruhe(2)
        ck('the search finds the words of before and says where it stands now', 'Gartenjahr: Blüte' in S['Blühkalender'] and 'Sonne und Platz: Platz' in S['Platz-Finder'] and 'Vergleichen: Heute' in S['Vorher'] and 'Bauen: Tagebuch' in S['Tagebuch']
           and 'Genießen: Musik' in S['Radio'], json.dumps(S, ensure_ascii=False)[:600])
        pg.click('#ggtop [data-gg=listen]'); ruhe(3); kal = E("!!document.querySelector('#ggpop [data-kalmon]')"); bild('5_listen')
        pg.click('#ggpop [data-akt="gartenjahr"]'); lande()
        ck('„Plan & Listen“ has no calendar of its own, one button leads to „Gartenjahr“', not kal and len(J(KOPF)) == 1 and J(KOPF)[0]['name'] == 'Gartenjahr', json.dumps([kal, J(KOPF)], ensure_ascii=False)[:300])
        frei()
        pg.click('#ggtop [data-gg=listen]'); ruhe(3); pg.click('#ggpop [data-akt="anfangen"]'); lande()
        ck('„Womit anfangen?“ leads to the next weekend', len(J(KOPF)) == 1 and J(KOPF)[0]['name'] == 'Bauen' and E("GGWOCHE.an"), json.dumps(J(KOPF), ensure_ascii=False)[:300]); bild('6_anfangen')
        frei()
    except Exception as e:
        ck('the test ran through', False, repr(e)[:500])
        try:
            bild('99_fehler')
        except Exception:
            pass
    ck.errors(errs)
    ck.done()
