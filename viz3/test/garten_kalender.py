# qwen/gartenkalender: the garden calendar, since V26 the tab „Arbeiten“ of „Gartenjahr“ (gg/gg_arbeiten.js; it stood in "Plan & Listen" before): after planning three
# plants (Apfel, Tomate, Hainbuche) the window shows the twelve months as chips with the month of the garden preselected; clicking a
# month shows what the plant data of the plan says – plant, care, harvest, frost protection – with the count; empty groups are left out,
# an empty month says "Nichts in diesem Monat." Pictures: out/garten_kalender/ (page pictures – lib.page_shot).
#   bash tools/browser_lock.sh python3 viz3/test/run.py --port 8951 --serve garten_kalender
import sys, os, json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import lib

port = sys.argv[1]
OUT = lib.out('garten_kalender')
ck = lib.Checks('garten_kalender')

with lib.browser() as b:
    errs = []
    pg = lib.page(b, 1280, 760, errs, tier='schnell')
    E = pg.evaluate
    J = lambda js: json.loads(pg.evaluate('JSON.stringify(' + js + ')'))
    MISS = []

    def raf(n=2):
        for _ in range(n):
            E("new Promise(r => requestAnimationFrame(() => r()))")

    def click(sel):
        """a real click; where something lies over the control, a click by script (counted)"""
        try:
            pg.click(sel, timeout=15000)
        except Exception as ex:
            MISS.append(sel + ' ' + repr(ex)[-300:])
            E("document.querySelector(%s).click()" % json.dumps(sel))
        raf()

    def page_shot(name):
        lib.page_shot(pg, OUT, name)

    # the calendar as the eye sees it: preselected month, groups with their rows, the "nothing to do" note
    KAL = """(() => { const e = document.getElementById('ggarbeiten'); if (!e || e.hidden) return null;
      const G = [...e.querySelectorAll('.gg-er-t')].slice(1), L = G.map(t => ({ n: t.querySelector('h5').textContent, rows: [...t.querySelectorAll('li')].map(li => ({ b: (li.querySelector('b') || {}).textContent, t: li.textContent })) }));
      return { kopf: e.querySelector('.gg-kopf').textContent, nmon: e.querySelectorAll('[data-kalmon]').length,
        on: [...e.querySelectorAll('[data-kalmon]')].filter(x => x.classList.contains('on')).map(x => x.dataset.kalmon),
        groups: L.filter(g => g.rows.length), leer: L.every(g => !g.rows.length) ? G[0].querySelector('.gg-leise').textContent : null }; })()"""

    try:
        lib.garten(pg, port, '?modus=garten&gg=1')
        pg.wait_for_function("GPLAN.ready", timeout=60000)
        raf()
        for i, pid in enumerate(['apfel-topaz', 'tomate', 'hainbuche']):
            E(f"GPLAN.add('{pid}', 5 + {i} * 2, -21)")
        raf()
        E("GG.waehle(null)")
        raf()
        st = J("(() => ({ np: GPLAN.state.items.length, planted: GPLAN.state.items.map(i => i.planted), mon: GPLAN.seasonMonth() }))()")
        ck('three plants in the plan, none planted yet', st['np'] == 3 and all(not x for x in st['planted']), json.dumps(st))

        click('#ggtop [data-gg=listen]')
        raf(3)
        click('#ggpop [data-akt=gartenjahr]')
        raf(3)
        click('#ggbluete [data-reiter=arbeiten]')
        raf(3)
        k0 = J(KAL)
        ck('"Gartenjahr" shows the works of a month: twelve month chips, the month of the garden preselected',
           k0 is not None and k0['nmon'] == 12 and k0['on'] == [str(st['mon'])] and k0['kopf'].startswith('Gartenjahr'),
           json.dumps([k0, st], ensure_ascii=False)[:400])
        page_shot('k0_kalender')

        click('#ggarbeiten [data-kalmon="5"]')
        raf(3)
        k5 = J(KAL)
        ck('May: the unplanted tomato is in "Pflanzen" with its planting time; apple and hornbeam are not yet their time, nothing else is due',
           k5 is not None and k5['on'] == ['5'] and [g['n'] for g in k5['groups']] == ['Pflanzen']
           and k5['groups'][0]['rows'] == [{'b': 'Tomate', 't': 'Tomate: Pflanzzeit Mai–Juni'}],
           json.dumps(k5, ensure_ascii=False)[:500])
        page_shot('k1_mai')

        click('#ggarbeiten [data-kalmon="10"]')
        raf(3)
        k10 = J(KAL)
        g10 = k10['groups'][0] if k10['groups'] else {'n': None, 'rows': []}
        ck('October: apple and hornbeam are in their planting time, counted; nothing to care, harvest or protect (unplanted, frost hard)',
           k10 is not None and k10['on'] == ['10'] and [g['n'] for g in k10['groups']] == ['Pflanzen']
           and [r['b'] for r in g10['rows']] == ['Apfel ‚Topaz‘', 'Hainbuche'] and all('Pflanzzeit Oktober–April' in r['t'] for r in g10['rows']),
           json.dumps(k10, ensure_ascii=False)[:500])
        page_shot('k2_oktober')

        click('#ggarbeiten [data-kalmon="7"]')
        raf(3)
        k7 = J(KAL)
        ck('July: nothing is due for the plants – empty columns that say so',
           k7 is not None and k7['on'] == ['7'] and k7['groups'] == [] and 'Nichts in diesem Monat' in (k7['leer'] or ''),
           json.dumps(k7, ensure_ascii=False)[:300])
        page_shot('k3_juli')

        # the whole year into one's own calendar (gplan/gp_kalender_datei.js; what is in it: unit/gp_kalender_datei.test.mjs)
        with pg.expect_download(timeout=60000) as d:
            click('#ggarbeiten [data-arb="datei"]')
        with open(d.value.path(), encoding='utf8') as f:
            ics = f.read().replace('\n ', '')
        ck('„In meinen Kalender“: a file with an entry for every month, the plants’ planting time among them',
           d.value.suggested_filename == 'gartenjahr.ics' and ics.count('RRULE:FREQ=YEARLY') == 12 and 'SUMMARY:Pflanzzeit im Oktober' in ics and 'Apfel' in ics, ics[:400])

        if MISS:
            print('note clicks by script', json.dumps(MISS)[:600], flush=True)
        ck('every click with the real mouse', not MISS, json.dumps(MISS)[:300])
    except Exception as e:
        ck('the test ran through', False, repr(e)[:400])
        try:
            page_shot('99_fehler')
        except Exception:
            pass
    ck.errors(errs)
    ck.done()
