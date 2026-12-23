# v25-praxis: the window „Dieses Wochenende“ (gg/gg_wochenende.js) in the garden workplace on a laptop, 1280 × 631, with the real mouse:
#   nothing made, nothing asked before it is opened · an empty draft: the garden alone · a shed and a raised bed: the two days step by step, no request leaves the test browser ·
#   three people get further than one · the next weekend begins where this one ends · rain on Saturday from a forecast put in by hand: nobody on the roof, the boards are painted
#   ahead · the page of paper: one A4 page · „Geschafft“ on Saturday and on Sunday evening writes steps, hours and weather into the diary, and the sheet goes on after them · Esc closes,
#   all is remembered.
# What it works out is tested without a browser: viz3/test/unit/v25_woche.test.mjs; prices, lists and hours: v25_praxis.test.mjs.
#   bash tools/browser_lock.sh python3 viz3/test/run.py --port 9241 --serve v25_praxis
# Pictures in out/v25_praxis/.
import sys, os, json, time, re
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import lib

port = sys.argv[1]
OUT = lib.out('v25_praxis')
ck = lib.Checks('v25_praxis')
W, H = 1280, 631
# a forecast put in by hand: rain on the first day of every request's weekend until five, dry and warm on the next
MOCK = """(regen => { window.WOURL = []; WETTER.mock(url => { WOURL.push(url); const q = new URL(url).searchParams, a = Date.parse(q.get('start_date') + 'T00:00:00Z') / 36e5, b = Date.parse(q.get('end_date') + 'T00:00:00Z') / 36e5 + 24,
  h = { time: [], temperature_2m: [], precipitation: [], snowfall: [], cloud_cover: [], wind_gusts_10m: [], weather_code: [], relative_humidity_2m: [] };
  for (let u = a; u < b; u++) { const d = new Date(u * 36e5), s = (d.getUTCHours() + 2) % 24, nass = d.getUTCDate() === regen && s > 7 && s < 18, tag = s > 8 && s < 19;
    h.time.push(u * 3600); h.temperature_2m.push(tag ? (nass ? 10 : 16) : 6); h.precipitation.push(nass ? 1.1 : 0); h.snowfall.push(0); h.cloud_cover.push(nass ? 100 : 20); h.wind_gusts_10m.push(18); h.weather_code.push(nass ? 63 : 1); h.relative_humidity_2m.push(nass ? 96 : 62); }
  return { hourly: h }; }); })"""
FENSTER = """(() => { const e = document.getElementById('ggwochenende'); if (!e || e.hidden) return null; const r = e.getBoundingClientRect(), I = e.querySelector('.gg-inhalt'), z = e.querySelector('.gg-wo-ziel'), zr = z && z.getBoundingClientRect(),
  t = e.querySelector('.gg-wo-tag'), tr = t && t.getBoundingClientRect(), f = e.querySelector('footer').getBoundingClientRect();
  return { l: Math.round(r.left), t: Math.round(r.top), w: Math.round(r.width), b: Math.round(r.bottom), ziel: z ? z.textContent : '', zielSicht: !!zr && zr.bottom < f.top, tagSicht: !!tr && tr.top + 90 < f.top,
    breit: I.scrollWidth <= I.clientWidth + 1, text: I.textContent, tage: [...e.querySelectorAll('.gg-wo-tag')].map(d => ({ kopf: d.querySelector('header').textContent, zeilen: [...d.querySelectorAll('ol>li')].map(l => l.className + ' ' + l.querySelector('time').textContent + ' ' + l.querySelector('div').textContent) })),
    kasten: [...e.querySelectorAll('.gg-wo-falt')].map(d => d.dataset.woFalt + (d.open ? '+' : '')), fuss: [...e.querySelectorAll('footer button')].map(b => { const q = b.getBoundingClientRect(); return b.textContent + (q.right <= r.right && q.width > 20 ? '' : ' (ragt hinaus)'); }) }; })()"""
PLAN = """(() => { const D = GGWOCHE.D; return D && { n: D.n, we: D.we.text, saetze: D.saetze, fertig: D.fertig, vorhersage: D.vorhersage, ms: Math.round(GGWOCHE.U.ms), vor: D.P ? D.P.vor.map(v => ({ name: v.name, ab: v.ab, bis: v.bis, nrn: v.nrn, std: +v.std.toFixed(2) })) : null,
  sa: D.P ? D.P.tage[0].zeilen.map(z => z.art + ':' + (z.titel || '') + (z.vorab ? ' (vorab)' : '')) : null, eur: D.einkauf ? D.einkauf.eur : 0 }; })()"""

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

    def ruhe():
        steps(3); raf(); time.sleep(0.15); raf()

    def bild(name):
        steps(2); raf()
        lib.page_shot(pg, OUT, name)

    try:
        lib.boot(pg, port, '?modus=garten&gg=1&bauphase=0')
        E("['pav-gbau-v1','pav-gg-woche-v1','pav-trupp-v1'].forEach(k => localStorage.removeItem(k))")
        E("if (!DN.active) GAME.setMode('auto'); CLOCK.t = Math.floor(CLOCK.t / 1440) * 1440 + 13 * 60; CLOCK.setRate && CLOCK.setRate('stop'); DN.update(true)")
        lib.settle_light(pg)
        steps(12); raf()
        E("GBAU.clear(); GPLAN.plannedClear && GPLAN.plannedClear()")
        steps(6)
        st = J("({ gg: GG.on, api: !!window.GGWOCHE, el: !!document.getElementById('ggwochenende'), n: GGWOCHE.U.n, f: GG.funktionen().filter(f => f.id === 'wochenende').length })")
        ck('nothing made and nothing worked out before it is opened; one entrance', st['gg'] and st['api'] and not st['el'] and st['n'] == 0 and st['f'] == 1, json.dumps(st))

        # ---- an empty draft
        E("GGWOCHE.U.heute = '2027-04-21'")
        lib.werkzeug(pg, 'wochenende'); ruhe()
        f = J(FENSTER)
        ck('an empty draft: the garden\'s own tasks of April, nothing invented', f and 'Noch nichts geplant' in f['ziel'] and f['kasten'] == ['garten'] and 'Sa 24. bis So 25. April' in f['text'], json.dumps(f, ensure_ascii=False)[:500])

        # ---- a shed and a raised bed
        E("GBAU.add('schuppen', 4, -30, { az: 180 })")
        E("GBAU.add('hochbeet', -3, -24, { az: 0 })")
        E("GBAU.add('gartenbank', -6, -26, { az: 0 })")
        steps(8)
        E("GG.waehle(null)"); ruhe()
        lib.until(pg, "GGWOCHE.D && GGWOCHE.D.P", 60); ruhe()
        f, p = J(FENSTER), J(PLAN)
        print('plan', json.dumps(p, ensure_ascii=False), flush=True)
        ck('the window stands at the left, inside the picture; the sentence and the first day are seen without scrolling', f['l'] == 12 and f['w'] <= 400 and f['b'] <= H and f['zielSicht'] and f['tagSicht'] and f['breit'], json.dumps({k: f[k] for k in ('l', 't', 'w', 'b', 'zielSicht', 'tagSicht', 'breit')}))
        ck('the largest thing first: the shed, two days with times', p['vor'][0]['name'] == 'Geräteschuppen' and len(f['tage']) == 2 and all(len(t['zeilen']) > 1 for t in f['tage']) and 'Schritt' in ' '.join(p['saetze']), f['ziel'][:300])
        ck('the lists are folded, what has to be asked before stands open', f['kasten'][:2] == ['klaeren+', 'kaufen'] and all(k in f['kasten'] for k in ('holz', 'packen', 'regen', 'garten')), ' '.join(f['kasten']))
        ck('no word that is not one', not re.search(r'undefined|NaN|\[object|null', f['text']), (re.search(r'.{30}(undefined|NaN|\[object|null).{30}', f['text']) or [''])[0])
        ck('all buttons inside the window', len(f['fuss']) == 3 and not any('ragt' in k for k in f['fuss']), ' · '.join(f['fuss']))
        ck('no request leaves the test browser: it says so and takes the usual weather', not p['vorhersage'] and 'Keine Vorhersage erreichbar' in f['text'], f['text'][-140:])
        ck('it says when the shed stands if one builds at weekends only', 'Wochenende ab' in p['fertig'], p['fertig'])
        ck('worked out quickly', p['ms'] < 4000, p['ms'])
        E("GG.ansicht('vogel')"); steps(30); ruhe()
        bild('w1_erster_blick')

        # ---- one, three people
        # (one begins with four, the crew's own default: first one alone, then three)
        pg.click('#ggwochenende [data-trupp="1"]', timeout=60000); ruhe()
        p1 = J(PLAN)
        pg.click('#ggwochenende [data-trupp="3"]', timeout=60000); ruhe()
        p3 = J(PLAN)
        ck('three get further than one', p1['n'] == 1 and p3['n'] == 3 and p3['vor'][0]['bis'] > p1['vor'][0]['bis'], f"{p1['vor'][0]['bis']} → {p3['vor'][0]['bis']}")
        # ---- the next weekend
        pg.click('#ggwochenende [data-wo="spaeter"]', timeout=60000); ruhe()
        q = J(PLAN)
        ck('the next weekend (the first of May is a holiday) begins where this one ended', '1. bis So 2. Mai' in q['we'] and q['vor'][0]['ab'] == p3['vor'][0]['bis'] and 'Tag der Arbeit' in J(FENSTER)['text'], json.dumps(q['vor'], ensure_ascii=False)[:300])
        pg.click('#ggwochenende [data-wo="frueher"]', timeout=60000); ruhe()

        # ---- rain on Saturday, the walls stand already
        E(MOCK + '(24)')
        pg.click('#ggwochenende [data-wo="zu"]', timeout=60000); raf()
        lib.werkzeug(pg, 'wochenende'); ruhe()
        pg.select_option('#ggwochenende select[data-wo-ab]', '20', timeout=60000); ruhe()
        lib.until(pg, "GGWOCHE.D.vorhersage", 30); ruhe()
        r, f = J(PLAN), J(FENSTER)
        print('regen', json.dumps(r, ensure_ascii=False), flush=True)
        dach = [z for z in r['sa'] if re.search(r'Dachschalung|Dachpappe|Vordeckbahn', z)]
        ck('the forecast is asked for once, for these days only', len([u for u in J('WOURL') if 'start_date=2027-04-2' in u]) == 1, json.dumps(J('WOURL'))[:300])
        ck('rain on Saturday: nobody on the roof, the boards are painted ahead under cover', r['vorhersage'] and not dach and any('(vorab)' in z for z in r['sa']) and 'Regen' in f['tage'][0]['kopf'], json.dumps(r['sa'], ensure_ascii=False))
        ck('it says why', 'muss warten' in f['text'] and 'Open-Meteo' in f['text'], '')
        bild('w2_regen')

        # ---- the lists, folded until one wants them
        pg.select_option('#ggwochenende select[data-wo-ab]', '0', timeout=60000); ruhe()
        pg.select_option('#ggwochenende select[data-wo-dazu]', index=1, timeout=60000); ruhe()
        z = J(PLAN)
        ck('a second thing is taken along', len(z['vor']) == 2 and z['vor'][1]['name'] in ('Hochbeet', 'Gartenbank'), json.dumps(z['vor'], ensure_ascii=False)[:300])
        pg.click('#ggwochenende [data-wo-falt="kaufen"] summary', timeout=60000); raf()
        E("document.querySelector('#ggwochenende [data-wo-falt=\"kaufen\"]').scrollIntoView({ block: 'center' })")
        kauf = J("(() => { const D = GGWOCHE.D, t = document.querySelector('#ggwochenende [data-wo-falt=\"kaufen\"]').textContent; return { t, n: D.einkauf.kaufen.length, eur: D.einkauf.eur, holz: D.einkauf.holz.length }; })()")
        ck('what to buy till Friday, with prices, weight and trips; own timber stands apart', 'Freitag, 23. April' in kauf['t'] and '€' in kauf['t'] and re.search(r'liefern lassen|Autoanhänger', kauf['t']) and kauf['holz'] > 0, kauf['t'][:300])
        bild('w3_einkaufen')

        # ---- one page of paper
        with pg.expect_popup(timeout=60000) as pi:
            pg.click('#ggwochenende [data-wo="druck"]', timeout=60000)
        w = pi.value
        w.wait_for_selector('.blatt', timeout=60000)
        m = w.evaluate("(() => { const b = document.querySelector('.blatt'), S = [...b.querySelectorAll('.spalten>div')].map(e => Math.round(e.getBoundingClientRect().height)); return { h: b.offsetHeight / 96 * 25.4, f: b.style.getPropertyValue('--f'), breit: b.scrollWidth <= b.clientWidth + 1, S, t: b.textContent.length, skript: document.scripts.length, k: [...b.querySelectorAll('.kasten h2')].map(e => e.textContent) }; })()")
        pdf = os.path.join(OUT, 'blatt.pdf')
        w.pdf(path=pdf, prefer_css_page_size=True, print_background=True)
        n = len(re.findall(rb'/Type\s*/Page\b', open(pdf, 'rb').read()))
        print('blatt', json.dumps(m, ensure_ascii=False), n, 'Seiten', flush=True)
        ck('one page A4, letters one can read', n == 1 and m['h'] <= 273 and float(m['f'][:-2]) >= 7.6 and m['breit'] and m['skript'] == 0, f"{n} Seiten, {m['h']:.0f} mm, {m['f']}")
        try:
            w.set_viewport_size({'width': 860, 'height': 1200})
            w.locator('.rahmen').screenshot(path=os.path.join(OUT, 'blatt.png'), timeout=40000); print('shot blatt', flush=True)
        except Exception as e:
            print('note no picture blatt', repr(e)[:160], flush=True)
        w.close()
        t = E("GGWOREIN.text(GGWOCHE.D)")
        open(os.path.join(OUT, 'text.txt'), 'w', encoding='utf-8').write(t)
        ck('the same as text', 'Samstag, 24. April' in t and 'Einkaufen bis' in t and 'Einpacken' in t and not re.search(r'undefined|NaN|\[object', t), t[:200])
        pg.context.grant_permissions(['clipboard-read', 'clipboard-write'])
        pg.click('#ggwochenende [data-wo="text"]', timeout=60000); time.sleep(0.3); ruhe()
        m = E("navigator.clipboard.readText()")
        ck('a short message for the helpers: when, what, what to bring', m.startswith('Am Wochenende Sa 24.') and 'Samstag, 24. April, 8:00' in m and 'Bitte mitbringen' in m and len(m) < 900 and '€' not in m, m)

        # ---- the evenings: before it has begun nothing is done, on Saturday only Saturday is
        ck('„Geschafft“ rests until the weekend has begun', E("document.querySelector('#ggwochenende [data-wo=\"buch\"]').disabled"), '')
        def abend(tag):
            E(f"GGWOCHE.U.heute = '{tag}'; GGWOCHE.U.html = ''")
            pg.click('#ggwochenende [data-trupp="2"]', timeout=60000); ruhe()
            pg.click('#ggwochenende [data-trupp="3"]', timeout=60000); ruhe()
            vor, n = J(PLAN), E("GGTAGEBUCH.alle().length")
            pg.click('#ggwochenende [data-wo="buch"]', timeout=60000)
            lib.until(pg, f"document.body.dataset.ggtb === '1' && GGTAGEBUCH.alle().filter(e => e.stunden > 0).length > {n}", 60); ruhe(); time.sleep(0.8); ruhe()
            return vor
        abend('2027-04-24')
        e = J("GGTAGEBUCH.alle().map(e => ({ tag: e.tag, titel: e.titel, stunden: e.stunden, bau: e.bau && e.bau.name, text: e.text, wetter: e.wetter, grad: e.grad }))")
        print('tagebuch', json.dumps(e, ensure_ascii=False)[:900], flush=True)
        s = next((x for x in e if 'Geräteschuppen' in x['titel']), None)
        ck('„Geschafft“ on Saturday evening: a page in the diary with the steps of Saturday, the hours of all hands, the weather', s and s['stunden'] > 10 and s['tag'] == '2027-04-24' and '1. ' in s['text'] and 'Rückwand' in s['text'] and 'Vorderwand' in s['text'] and 'Löcher' not in s['text'] and s['wetter'] == 'regen' and s['grad'] == 10, json.dumps(s, ensure_ascii=False)[:400])
        bild('w4_tagebuch')
        E("GGTAGEBUCH.zu()"); ruhe()
        so, f = J(PLAN), J(FENSTER)
        ck('what is left of this weekend is its Sunday, and it goes on after what is done', so['we'] == 'Sonntag, 25. April' and so['vor'][0]['ab'] == 1 and len(f['tage']) == 1 and not any('Rückwand' in z for z in so['sa']), json.dumps(so, ensure_ascii=False)[:400])
        vor = abend('2027-04-25')
        E("GGTAGEBUCH.zu()"); ruhe()
        n1 = J(PLAN)
        ck('on Sunday evening: the next weekend, from where this one ended', n1['we'] == 'Sa 1. bis So 2. Mai' and n1['vor'][0]['ab'] == vor['vor'][0]['bis'] and E("document.querySelector('#ggwochenende .gg-wo-wann small').textContent").startswith('Nächstes Wochenende'), f"{n1['we']}: {n1['vor'][0]['ab']} nach {vor['vor'][0]['bis']}")
        # ---- closed with Esc, all remembered
        pg.keyboard.press('Escape'); ruhe()
        zu = E("!GGWOCHE.an && document.getElementById('ggwochenende').hidden")
        mk = J("JSON.parse(localStorage.getItem('pav-gg-woche-v1'))")
        ck('Esc closes it; what is built and how far it is stays in this browser', zu and mk and len(mk['was']) == 2 and any(a['i'] > 0 for a in mk['ab'].values()), json.dumps(mk))
    except Exception as ex:
        import traceback
        traceback.print_exc()
        ck('ran to the end', False, repr(ex)[:400])
        bild('zz_fehler')
    ck.errors(errs)
ck.done()
