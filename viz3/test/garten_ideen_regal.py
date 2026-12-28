# feat/garten-ideen: the shelf „Ideen“ in the workplace of the garden mode (GG, `?gg` under a test) – it comes first in the library, the
# wish typed with the real keyboard and Enter makes an idea that lies in a new draft on the garden of today (phase 0, from above, the
# whole garden); „Noch eine“ gives the untouched draft back instead of taking another one; the curated gardens appear as cards and a
# click lays one into a new draft; nothing the app's advisers warn about. Pictures in out/garten_ideen_regal/.
#   bash tools/browser_lock.sh python3 viz3/test/run.py --port 9074 --serve garten_ideen_regal
import sys, os, time, json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import lib

port = sys.argv[1]
OUT = lib.out('garten_ideen_regal')
ck = lib.Checks('garten_ideen_regal')
# (strauch-heute, since V25: a hedge says which wild shrub of today gives way for it – good to know, nothing wrong)
MIT_DEM_DING = {'aussenbereich', 'ofen', 'feuer-regel', 'frost', 'strauch-heute'}
PFL_MIT = {'frost', 'boden', 'schutz'}
WUNSCH = 'Platz für Feste mit Sauna, wenig Arbeit'

with lib.browser() as b:
    errs = []
    pg = lib.page(b, 1280, 760, errs, tier='mittel')
    E = pg.evaluate
    J = lambda js: json.loads(pg.evaluate('JSON.stringify(' + js + ')'))

    def steps(n=6, dt=0.05):
        for _ in range(n):
            E(f"GAME.step({dt})")

    def raf(n=2):
        for _ in range(n):
            E("new Promise(r => requestAnimationFrame(() => r()))")

    def warte(js, s=120):
        t0 = time.time()
        while time.time() - t0 < s:
            if E(js):
                return round(time.time() - t0, 1)
            steps(2)
            raf(1)
            time.sleep(0.3)
        return None

    # (v26-zusammen: since V26 a garden is made beside the page and comes up in steps, „Der Garten entsteht …“ – looked at once it stands: something else in
    # its draft than before, and nothing rising any more)
    def steht(js='true', s=120):
        dt = warte(f"({js}) && !GGIDEEN.laeuft && !!GGIDEEN.regal.platz && GGIDEEN.regal.platz.spur !== window.__spur && !GB3D.steigt()", s)
        E("window.__spur = (GGIDEEN.regal.platz || {}).spur || ''; 0")
        return dt

    def berater():
        st = J("""({ warn: GBAU.warnings.filter(w => w.lvl === 'warn' || w.lvl === 'hint').map(w => w.lvl + ' ' + w.k + ': ' + w.text),
              pw: GPLAN.warnings.map(w => w.level + ' ' + w.key + ': ' + w.text) })""")
        bad = [w for w in st['warn'] if w.split(' ')[0] == 'warn' or w.split(' ')[1].rstrip(':') not in MIT_DEM_DING]
        badp = [w for w in st['pw'] if w.split(' ')[0] == 'warn' or w.split(' ')[1].rstrip(':') not in PFL_MIT]
        return bad + badp

    benutzt = "GBAU.ALLE.filter(k => GBAU.draftUsed(k)).length"
    try:
        lib.garten(pg, port, '?modus=garten&gg=1')
        E("localStorage.removeItem('pav-gbau-v1'); localStorage.removeItem('pav-gplan-v1')")
        steps(6)
        raf()
        st = J("({ on: !!(window.GG && GG.on), erstes: GG.regale[0] && GG.regale[0].id, wach: GGIDEEN.wach, karten: GGIDEEN.regal.karten })")
        # (the plot itself is read at once: every garden's place on the shelf shows it, empty, until its plan is drawn)
        ck('the workplace is on; the shelf „Ideen“ comes first; no idea is made yet', st['on'] and st['erstes'] == 'ideen' and st['karten'] == 0, json.dumps(st))

        # ---- the shelf opens: the wish field, the themes, the amount, the button; the curated gardens are drawn one by one ----
        E("GG.bibliothek.zeige('ideen')")
        raf(3)
        kopf = J("({ feld: !!document.querySelector('#ggbib .gg-ideen-wunsch'), chips: document.querySelectorAll('#ggbib .gg-ideen-themen [data-thema]').length, regler: !!document.querySelector('#ggbib .gg-ideen-dichte input'), knopf: !!document.querySelector('#ggbib .gg-ideen-neu'), privat: (document.querySelector('#ggbib .gg-ideen-privat') || {}).textContent || '' })")
        ck('the head of the shelf: wish field, six theme chips, the amount, „Neue Idee“, one line on what leaves the browser', kopf['feld'] and kopf['chips'] == 6 and kopf['regler'] and kopf['knopf'] and len(kopf['privat']) > 20, json.dumps(kopf, ensure_ascii=False))
        dt = warte("GGIDEEN.regal.kur >= 8", 240)
        raf(2)
        n = E("document.querySelectorAll('#ggbib .gg-card').length")
        ck('the curated gardens appear as cards with a sketch', dt is not None and n >= 8 and E("!!document.querySelector('#ggbib .gg-card svg.gg-ideen-skizze')"), f'{n} cards after {dt} s')
        lib.page_shot(pg, OUT, '1_regal')

        # ---- the wish, typed: Enter makes the idea, it lies in a new draft on the garden of today ----
        cur0 = E("GBAU.state.entw.cur")
        # (V21u: an idea of one's own is folded away below the switch – the finished gardens stand at the top)
        pg.click('#ggbib [data-falt="ideen:eigen"]>summary')
        raf(2)
        pg.click('#ggbib .gg-ideen-wunsch')
        pg.keyboard.type(WUNSCH, delay=20)
        fokus = E("document.activeElement && document.activeElement.classList.contains('gg-ideen-wunsch') && document.activeElement.value")
        pg.keyboard.press('Enter')
        dt = steht("GGIDEEN.regal.karten >= 1")
        steps(8)
        raf(2)
        st = J("""({ r: GGIDEEN.regal, cur: GBAU.state.entw.cur, n: GBAU.state.items.length, phase: window.PHASE | 0, ansicht: GG.ansichtNow(),
               sauna: GBAU.state.items.some(it => /^sauna/.test(it.typ)), name: GGIDEEN.idee && GGIDEEN.idee.name, used: """ + benutzt + " })")
        ck('the wish typed and Enter: an idea with a sauna in a new draft, phase 0, the whole garden from above; the field kept the text while typing',
           dt is not None and fokus == WUNSCH and st['r']['platz'] and st['cur'] == st['r']['platz']['k'] and st['n'] >= 8 and st['phase'] == 0 and st['ansicht'] == 'vogel' and st['sauna'] and st['cur'] != cur0,
           json.dumps(st, ensure_ascii=False) + f' after {dt} s')
        ck('the wish was understood by its key words (no key here) and said in one line', 'Verstanden' in st['r']['status'] and ('Sauna' in st['r']['status'] or 'Wellness' in st['r']['status']), st['r']['status'])
        bad = berater()
        ck('the app\'s advisers have nothing to warn about', not bad, ' | '.join(bad[:4]))
        lib.page_shot(pg, OUT, '2_idee_vogel')
        lib.shot(pg, OUT, '2_idee_bild', 0.9)

        # ---- „Noch eine“: another idea, the untouched draft is given back (no draft more is used) ----
        erst = st['r']['platz']['k']
        pg.click('#ggbib .gg-ideen-noch')
        dt = steht("GGIDEEN.regal.karten >= 2")
        steps(6)
        raf(2)
        st2 = J("({ r: GGIDEEN.regal, cur: GBAU.state.entw.cur, used: " + benutzt + ", erstFrei: !GBAU.draftUsed('" + erst + "') || GBAU.state.entw.cur === '" + erst + "' })")
        ck('„Noch eine“ makes another idea and gives the untouched draft back', dt is not None and st2['used'] == st['used'] and st2['erstFrei'] and st2['r']['karten'] == 2, json.dumps(st2, ensure_ascii=False))

        # ---- a changed idea stays: after a change, the next idea takes a new draft ----
        E("GBAU.remove(GBAU.state.items[GBAU.state.items.length - 1].id)")
        steps(2)
        vor = E(benutzt)
        pg.click('#ggbib .gg-ideen-noch')
        steht("GGIDEEN.regal.karten >= 3")
        steps(4)
        ck('an idea the user changed is never replaced: the next one takes another draft', E(benutzt) == vor + 1, f'{vor} → {E(benutzt)}')

        # ---- the wish with AI (a stand-in for KI.frage – no key, no request here): a good answer is used, a broken one falls back ----
        kt = E("""(async () => {
            const alt = Object.getOwnPropertyDescriptor(KI, 'ready'), altF = KI.frage, out = {};
            Object.defineProperty(KI, 'ready', { get: () => true, configurable: true });
            const gut = { name: 'Abend am Wasser', themen: { wellness: 0.9, selbstversorger: 0, natur: 0.4, werkhof: 0, feste: 0, familie: 0 }, muss: ['sauna', 'teich'], ohne: [], dichte: 0.4, satz: 'Sauna und Teich, sonst Wiese.' };
            let frage = null;
            KI.frage = async q => ((frage = q), { ok: true, text: JSON.stringify(gut) });
            out.gut = await GGIDEEN.verstehe('Ruhig, mit Sauna und Teich');
            out.frei = !!frage && frage.user.includes('Ruhig, mit Sauna und Teich') && !/\\d+\\.\\d+/.test(frage.user + frage.system);
            KI.frage = async () => ({ ok: true, text: '{"themen": {"wellness": 7}}' });
            out.kaputt = await GGIDEEN.verstehe('Ruhig, mit Sauna und Teich');
            KI.frage = async () => ({ ok: false, why: 'Keine Verbindung zum KI-Dienst.' });
            out.weg = await GGIDEEN.verstehe('Ruhig, mit Sauna und Teich');
            Object.defineProperty(KI, 'ready', alt);
            if (altF) KI.frage = altF; else delete KI.frage;
            return out;
          })()""")
        ck('the wish with AI: a good answer is used, a broken one or none falls back to the key words with one plain line; only the wish and the catalogue go out',
           kt['gut']['quelle'] == 'ki' and kt['gut']['name'] == 'Abend am Wasser' and kt['frei'] and kt['kaputt']['quelle'] == 'worte' and 'Stichwörter' in kt['kaputt']['zeile'] and 'Keine Verbindung' in kt['weg']['zeile'] and 'sauna' in kt['weg']['muss'],
           json.dumps({k: v.get('zeile') for k, v in kt.items() if isinstance(v, dict)}, ensure_ascii=False))

        # ---- a curated card: into a new draft ----
        vor = E(benutzt)
        cur1 = E("GBAU.state.entw.cur")
        name = E("(() => { const c = [...document.querySelectorAll('#ggbib .gg-card')].filter(q => q.querySelector('svg.gg-ideen-skizze')).pop(); c.click(); return c.querySelector('b').textContent; })()")
        steht('GGIDEEN.regal.gezeigt === ' + json.dumps(name))
        steps(6)
        raf(2)
        st3 = J("({ used: " + benutzt + ", gezeigt: GGIDEEN.regal.gezeigt, phase: window.PHASE | 0, cur: GBAU.state.entw.cur, n: GBAU.state.items.length })")
        # (the idea shown before was not changed: its draft is given back, as with „Noch eine“)
        ck('a click on a curated card lays that garden into a new draft (an untouched idea before it gives its draft back)',
           st3['used'] == vor and st3['cur'] != cur1 and st3['n'] >= 8 and st3['gezeigt'] == name and st3['phase'] == 0, json.dumps(st3, ensure_ascii=False) + ' ' + name)
        bad = berater()
        ck('the curated garden: the app\'s advisers have nothing to warn about', not bad, ' | '.join(bad[:4]))
        lib.shot(pg, OUT, '3_kuratiert_bild', 0.9)

        # ---- a garden in a style, then „Noch eine“: the next one in the same style (the gardens of the eight styles one by one: natur_ideen:stile) ----
        warte("GGIDEEN.regal.stile >= 8", 300)
        E("GGIDEEN.stilKarte(0)")
        steht()
        steps(8)
        raf(3)
        s0 = J("GGIDEEN.regal.letzte")
        pg.click('#ggbib .gg-ideen-noch')
        dt = warte("!GGIDEEN.laeuft && !!GGIDEEN.regal.letzte && GGIDEEN.regal.letzte.seed !== " + json.dumps((s0 or {}).get('seed')), 120)
        s1 = J("GGIDEEN.regal.letzte")
        steht()
        ck('„Noch eine“ after a garden in a style draws the next one in the same style', dt is not None and s0 and s1 and s1['gestalt'] == s0['gestalt'], json.dumps([s0, s1]))

        # ---- the large house on the slab: an idea for inspiration, never a building of today (Falko, 23.12.2026) ----
        E("GG.bibliothek.zeige('bestand')")
        raf(3)
        b0 = J("[...document.querySelectorAll('#ggbib .gg-card b')].slice(0, 9).map(b => b.textContent)")
        # (since V27 two cards for the trees of today stand before the buildings)
        h0 = [q for q in b0 if 'aum' not in q and 'äume' not in q]
        ck('the shelf „Bestand“: the garage is the first of the buildings of today, the pavilion is not in it', h0[:1] == ['Garage'] and 'Pavillon' not in b0, json.dumps(b0, ensure_ascii=False))
        E("GG.bibliothek.zeige('ideen')")
        raf(3)
        KARTE = "[...document.querySelectorAll('#ggbib .gg-card')].pop()"
        pv = [E(KARTE + ".querySelector('b').textContent"), E("window.PHASE | 0")]
        E(KARTE + '.click()')
        steps(4)
        raf(3)
        pv += [E("window.PHASE | 0"), J("GG.sel")]
        lib.page_shot(pg, OUT, '4_haus_als_idee')
        E(KARTE + '.click()')
        steps(4)
        raf(3)
        pv += [E("window.PHASE | 0")]
        ck('the large house is the last card of the ideas: a click tries it out, the next one brings the garage back',
           pv[0] == 'Haus mit Dachterrasse' and pv[1] == 0 and pv[2] > 20 and pv[3]['art'] == 'pavillon' and pv[4] == 0, json.dumps(pv, ensure_ascii=False))
        orte = []
        for s in ('dach', 'garten', 'bibliothek', 'bungalow'):
            E(f"document.querySelector('[data-spot={s}]').click()")
            steps(3)
            orte.append(E("window.PHASE | 0"))
        ck('its rooms in the menu „Orte“ are a visit: the house stands while one is in it, the garage is back afterwards', orte[0] > 20 and orte[1] == 0 and orte[2] > 20 and orte[3] == 0, json.dumps(orte))
    except Exception as e:
        import traceback
        traceback.print_exc()
        ck('the test ran through', False, str(e)[:300])
    ck.errors(errs)
    ck.done()
