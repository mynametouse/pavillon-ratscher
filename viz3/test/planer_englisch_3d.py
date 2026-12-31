# the 3D garden in English (src/grund/sprache/): a visitor's way through it, and which texts have no English yet (SPRACHE.offen). The program itself stays German.
#   bash viz3/planer/bauen.sh viz3/dist/planer && python3 viz3/test/run.py --serve planer_englisch_3d        one part only: planer_englisch_3d:weg, :alles
#   weg     the welcome, on foot, „Genießen“, the shelves, a thing and a plant of each kind of shelf, the tools with their tabs, „Plan & Listen“, hints, menu: not one German word
#   alles   one of every thing and of every plant, everything printed, every ready garden: what is missing is counted and written to out/planer_englisch_3d/offen.json
# New German sentences of other packages must not stop anybody: only on the branch planer/englisch a single one is a failure, elsewhere it takes more than GRENZE of them.
import sys, os, json, re, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import lib
port = sys.argv[1]; nur = sys.argv[2:] or ['weg', 'alles']
OUT = lib.out('planer_englisch_3d'); ck = lib.Checks('planer_englisch_3d'); errs = []; fenster = []; offen = {}
STRENG = os.environ.get('GITHUB_REF_NAME', 'planer/englisch') == 'planer/englisch'; GRENZE = 0 if STRENG else 40
# words nobody writes in English, for a second look that does not ask the translator itself
DEUTSCH = re.compile(r'(?<![\w‘’\'-])(?:und|der|das|nicht|für|ist|sind|wird|auf|eine[nmrs]?|oder|keine?|zum|zur|noch|nur|wie|über|nach|bei|aus|vom|beim|heute|hier|wenn|dein[es]?|Garten|Haus|Baum)(?![\w‘’\'-])')
ERLAUBT = re.compile(r'Garten\+Landschaft|Mein schöner Garten|Das Sichere Haus|bei der|‘[^’]*’')
def bild(pg, name): lib.page_shot(pg, OUT, name)

with lib.browser() as b:
    ctx = b.new_context(viewport={'width': 1280, 'height': 631})
    ctx.add_init_script("Object.defineProperty(navigator, 'webdriver', { get: () => false })")  # (as a visitor sees it: with the welcome)
    ctx.route('**/*', lambda r: r.continue_() if 'localhost' in r.request.url or r.request.url.startswith(('data:', 'blob:')) else r.abort())
    pg = ctx.new_page(); ctx.on('page', lambda p: fenster.append(p)); pg.on('pageerror', lambda e: errs.append('PAGEERR ' + str(e))); E = pg.evaluate; t0 = time.time()

    # what came up since the last step
    def merk(wo):
        for s in E('(L => (SPRACHE.offen.clear(), L))([...SPRACHE.offen])'): offen.setdefault(s, wo)
    def tu(wo, was, warte=120):
        if was.startswith('js:'): E(was[3:])
        else:
            L = pg.locator(was)
            if not L.count(): ck(f'{wo}: {was} is there', False); return
            L.first.dispatch_event('click')
        pg.wait_for_timeout(warte); merk(wo)
    def zu():
        pg.keyboard.press('Escape'); pg.wait_for_timeout(30)

    pg.goto(f'http://localhost:{port}/planer/garten.html?beispiel=hang&sprache=en&novoegel', wait_until='load')  # (without the birds: they have every single picture drawn anew, and without a graphics card everything else waits for that)
    pg.wait_for_function("window.PAV_LOADED && document.body.dataset.gg === '1' && window.GBAU && GBAU.on", timeout=180000); pg.wait_for_selector('#gpankunft', timeout=60000); pg.wait_for_timeout(500)
    print(f'loaded in {time.time() - t0:.0f} s', flush=True); bild(pg, '1-arrival'); merk('arrival'); ck('the card of the first moment speaks English', 'This is your garden as it is today' in pg.inner_text('#gpankunft') or 'This is what this garden looks like today' in pg.inner_text('#gpankunft'), pg.inner_text('#gpankunft')); tu('arrival', '#gpankunft [data-an=selbst]')
    # (the welcome with its pictures does not come by itself any more, „Werkzeuge“ still has it)
    E('GGNEU.zeige()'); pg.wait_for_selector('[data-neu=x]', timeout=30000); bild(pg, '1-welcome'); merk('welcome'); sicht = [('welcome', pg.inner_text('body'))]
    ck('the page is English', E("document.documentElement.lang") == 'en' and E('SPRACHE.an'))
    tu('welcome', '[data-neu=x]'); bild(pg, '2-garden'); sicht.append(('garden', pg.inner_text('body')))
    ck('the bar speaks English', all(w in sicht[-1][1] for w in ('Garden', 'Enjoy', 'Tools', 'Plan & lists', 'My gardens', 'Bird’s-eye view')), sicht[-1][1][:300])
    if 'weg' in nur:
        tu('on foot', '[data-v=fuss]', 600); bild(pg, '3-on-foot'); sicht.append(('on foot', pg.inner_text('body')))
        tu('enjoy', '[data-bereich=geniessen]', 1500); bild(pg, '4-enjoy'); sicht.append(('enjoy', pg.inner_text('body'))); tu('garden', '[data-bereich=garten]', 300)
        E("GBAU.view('plan')"); pg.wait_for_timeout(400); merk('plan'); bild(pg, '5-plan'); E('window.FREEZE = true')  # (from here on it is about words: the picture stands still)
        for f in E("[...document.querySelectorAll('#ggbib .gg-regale [data-fach]')].map(e => e.dataset.fach)"):
            tu('shelf ' + f, f'#ggbib .gg-regale [data-fach={f}]'); bild(pg, 'shelf-' + f); sicht.append(('shelf ' + f, pg.inner_text('#ggbib')))
            for g in E("[...document.querySelectorAll('#ggbib .gg-liste [data-gruppe]')].map(e => e.dataset.gruppe)"): tu(f'shelf {f}, {g}', f'#ggbib .gg-liste [data-gruppe="{g}"]', 40); sicht.append((f'shelf {f}, {g}', pg.inner_text('#ggbib')))
        # the search: things, plants and tools are found by their English names, the German ones still count
        for q, soll in (('bench', 'bench'), ('apple tree', 'apple'), ('Greenhouse', 'greenhouse'), ('hedgehog', 'hedgehog'), ('measure', 'measure'), ('Bank', 'bench')):
            LISTE = "[...document.querySelectorAll('#ggbib .gg-liste .gg-card, #ggbib .gg-liste .gg-fk')].slice(0, 6).map(e => e.innerText.toLowerCase())"
            E('q => GG.bibliothek.suche(q)', q)
            try: pg.wait_for_function(f'soll => {LISTE}.some(z => z.includes(soll))', arg=soll, timeout=30000)
            except Exception: pass
            ck(f'the search finds “{q}”', any(soll in z for z in E(LISTE)), str(E(LISTE))[:200])
        merk('search'); bild(pg, 'search'); E("GG.bibliothek.suche('')"); pg.wait_for_timeout(200)
        # a few things and plants, chosen: the window with facts, choices, hints
        for typ in ('gartenbank', 'laube', 'pergola', 'hochbeet', 'weg-frei', 'teich-frei', 'zaun-frei', 'feuerstelle', 'wassertank', 'saunahaus'):
            E("typ => { const T = GBKAT.TYPEN.map(t => t.id); if (!T.includes(typ)) return; GBAU.mehrere(add => add({ typ, x: 0, y: 2, az: 180, o: {} })); const L = GBAU.state.items; GG.waehle('bau', L[L.length - 1].id); }", typ)
            pg.wait_for_timeout(150); merk('thing ' + typ); sicht.append(('thing ' + typ, pg.inner_text('body'))); bild(pg, 'thing-' + typ)
        E("GPLAN.loadData()"); pg.wait_for_timeout(300)
        for p in ('apfel-rebella', 'hainbuche', 'lavendel', 'tomate', 'beinwell-bocking-14'):
            E("async p => { await GPLAN.loadData(); if (!GPLAN.data.db.list.some(q => q.id === p)) return; GPLAN.add(p, 3, 4); GG.waehle('pflanze', GPLAN.state.items.length - 1); }", p); pg.wait_for_timeout(200); merk('plant ' + p); sicht.append(('plant ' + p, pg.inner_text('body')))
        bild(pg, 'plant'); E('GG.waehle(null)')
        tu('tools', '#ggtop [data-gg=werkzeuge]'); bild(pg, '6-tools'); sicht.append(('tools', pg.inner_text('body')))
        for art, w in E("[...document.querySelectorAll('#ggpop [data-w], #ggpop [data-knopf]')].map(e => [e.dataset.w ? 'w' : 'knopf', e.dataset.w || e.dataset.knopf])"):
            if E("GG.fenster !== 'werkzeuge'"): tu('tools', '#ggtop [data-gg=werkzeuge]', 40)
            tu('tool ' + w, f'#ggpop [data-{art}="{w}"]', 150); sicht.append(('tool ' + w, pg.inner_text('body'))); bild(pg, 'tool-' + re.sub(r'\W', '', w))
            for r in E("[...document.querySelectorAll('.gg-kopf [data-reiter]')].filter(e => e.getClientRects().length && e.getAttribute('aria-selected') !== 'true').map(e => e.dataset.reiter)"):
                if pg.locator(f'.gg-kopf [data-reiter="{r}"]').count(): tu(f'tool {w}, {r}', f'.gg-kopf [data-reiter="{r}"]', 250); sicht.append((f'tool {w}, {r}', pg.inner_text('body')))
            zu()
        tu('lists', '#ggtop [data-gg=listen]'); bild(pg, '7-lists'); sicht.append(('lists', pg.inner_text('body')))
        for a in ('hinweise', 'kosten', 'entwplus'): tu(a, f'#ggtop [data-gg={a}]'); sicht.append((a, pg.inner_text('body'))); bild(pg, '8-' + a); zu()
        tu('season', '#ggtop [data-knopf=jahreszeit]'); sicht.append(('season', pg.inner_text('body'))); bild(pg, '8-season'); zu(); tu('help', '[data-hilfe]'); sicht.append(('help', pg.inner_text('body'))); bild(pg, '8-help'); zu()
        tu('menu', '#ggtop [data-gg=menu]'); bild(pg, '9-menu'); ck('the menu has the switch', pg.locator('#menu .gp-sprache').count() == 1 and pg.locator('#menu .gp-sprache').inner_text() == 'Deutsch')
        for g in E("[...document.querySelectorAll('#menu [data-go]')].map(e => e.dataset.go)"): tu('menu ' + g, f'#menu [data-go={g}]', 60); sicht.append(('menu ' + g, pg.inner_text('#menu'))); tu('menu', '#mback', 30)
        weg = dict(offen); print(f'{len(weg)} texts without English on the way ({time.time() - t0:.0f} s)')
        for s, wo in weg.items(): print('   ', wo, '…', s[:200])
        ck('no text without English on the way' if STRENG else f'at most {GRENZE} texts without English on the way', len(weg) <= GRENZE, f'{len(weg)}: ' + ' | '.join(list(weg)[:6])[:500])
        F = {}
        for wo, t in sicht:
            for z in t.split('\n'):
                if DEUTSCH.search(ERLAUBT.sub('', z)): F.setdefault(z.strip()[:160], wo)
        for z, wo in list(F.items())[:60]: print('    seen in', wo, '…', z)
        # every line a visitor saw, once and in its order: to read through after a change of the words (out/planer_englisch_3d/gesehen.txt)
        da = set()
        with open(os.path.join(OUT, 'gesehen.txt'), 'w') as f:
            for wo, t in sicht:
                L = [z for z in dict.fromkeys(z.strip() for z in t.split('\n')) if z and z not in da]; da.update(L)
                if L: f.write(f'== {wo}\n' + '\n'.join(L) + '\n')
        ck('nothing that looks German is to be seen' if STRENG else f'at most {GRENZE} lines look German', len(F) <= GRENZE, f'{len(F)}: ' + ' | '.join(list(F)[:6])[:500])
        # and back: as if nothing had been
        pg.evaluate("SPRACHE.schalte('de')"); pg.wait_for_timeout(400); zu(); t = pg.inner_text('body'); bild(pg, '9-german'); ck('back to German: the bar is German again', all(w in t for w in ('Garten', 'Genießen', 'Werkzeuge', 'Plan & Listen', 'Vogelblick')) and 'My gardens' not in t, t[:300])
        pg.evaluate("SPRACHE.schalte('en')"); pg.wait_for_timeout(300)
    if 'alles' in nur:
        E("GBAU.view('plan')"); pg.wait_for_timeout(300); E('window.FREEZE = true')
        n = E("""async () => { const T = GBKAT.TYPEN.map(t => t.id), W = {}; const nimm = wo => { for (const s of SPRACHE.offen) W[s] = W[s] || wo; SPRACHE.offen.clear(); }; const ruhe = () => new Promise(r => setTimeout(r, 0));
          for (let k = 0; k < T.length; k += 30) { const von = GBAU.state.items.length; GBAU.mehrere(add => T.slice(k, k + 30).forEach((typ, i) => add({ typ, x: -13 + (i % 6) * 5, y: 14 - Math.floor(i / 6) * 5, az: 180, o: {} })));
            for (const it of GBAU.state.items.slice(von)) { GG.waehle('bau', it.id); await ruhe(); nimm('thing ' + it.typ); } GG.waehle(null); }
          await GPLAN.loadData(); const L = GPLAN.data.db.list, von = GPLAN.state.items.length; L.forEach((p, i) => GPLAN.add(p.id, -12 + (i % 12) * 2, -8 + Math.floor(i / 12) * 2));
          for (let i = von; i < GPLAN.state.items.length; i++) { GG.waehle('pflanze', i); await ruhe(); nimm('plant ' + GPLAN.state.items[i].id); } GG.waehle(null); nimm('after');
          return [T.length, L.length, W]; }""")
        for s, wo in n[2].items(): offen.setdefault(s, wo)
        print(f'{n[0]} things, {n[1]} plants ({time.time() - t0:.0f} s)', flush=True)
        tu('hints', '#ggtop [data-gg=hinweise]'); bild(pg, '8-hints-all'); zu(); tu('cost', '#ggtop [data-gg=kosten]'); bild(pg, '8-cost-all'); zu()
        tu('lists', '#ggtop [data-gg=listen]', 80); A = [a for a in E("[...document.querySelectorAll('#ggpop [data-akt]')].map(e => e.dataset.akt)") if a not in ('zu', 'gartenplan')]
        for a in A:
            if E("GG.fenster !== 'listen'"): tu('lists', '#ggtop [data-gg=listen]', 40)
            tu('list ' + a, f'#ggpop [data-akt="{a}"]', 200); zu()
        E("(d => { document.body.append(d); d.hidden = true; d.append(...new DOMParser().parseFromString(GGPAPIER.html(), 'text/html').body.childNodes); })(document.createElement('div'))"); pg.wait_for_timeout(300); merk('garden plan')
        for i, p in enumerate(fenster):
            if p.is_closed(): continue
            t = p.inner_text('body'); D = [z.strip()[:160] for z in t.split('\n') if DEUTSCH.search(ERLAUBT.sub('', z))]; p.screenshot(path=os.path.join(OUT, f'print-{i}.png')); print(f'    page to print „{p.title()}“: {len(t)} characters, {len(D)} lines look German', D[:3]); merk('print ' + p.title()); p.close()
        G = E("(document.querySelector('#ggbib .gg-regale [data-fach=gaerten]').click(), document.querySelectorAll('#ggbib .gg-liste .gg-card').length)")
        for i in range(G): E("i => { const c = document.querySelectorAll('#ggbib .gg-liste .gg-card')[i]; if (c) (c.querySelector('button') || c).click(); }", i); pg.wait_for_timeout(150); merk(f'ready garden {i}')
        json.dump(offen, open(os.path.join(OUT, 'offen.json'), 'w'), ensure_ascii=False, indent=0)
        print(f'{len(offen)} texts without English in all of it ({time.time() - t0:.0f} s)'); je = {}
        for s, wo in offen.items(): je.setdefault(wo, []).append(s)
        for wo, L in sorted(je.items(), key=lambda q: -len(q[1]))[:40]: print('   ', len(L), wo, '…', ' | '.join(L[:3])[:260])
    ck('the guard had nothing to stop', E('GP_WACHE.verstoesse.length') == 0); ck.errors(errs); print(f'took {time.time() - t0:.0f} s'); ctx.close()
ck.done()
