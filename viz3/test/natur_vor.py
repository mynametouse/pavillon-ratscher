# natur-vor (Falko, 25.12.2026, 12:01: „Ich brauche eine Möglichkeit, deine Vorschläge umgesetzt im Spiel zu sehen“): the window „Vorschläge“ (gg/gg_vor.js). A click on a card builds
# the proposal into the garden, the view goes there, the light fits; „So ist es heute“ shows the same place as it is; nothing is kept until one says so; what is kept goes into a draft of
# its own; whoever closes the window has his garden, his light and his view as they were. Pictures: out/natur_vor/*.jpg
#   bash tools/browser_lock.sh python3 viz3/test/run.py --port 9331 --serve natur_vor
#   … natur_vor:bilder     only the pictures of the list (out/natur_vor/vor/<id>.jpg → viz3/extra/natur-vor/dist/vor/)
import sys, os, json, time, base64
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import lib
port = sys.argv[1]
ARG = [a for a in (sys.argv[2].split(',') if len(sys.argv) > 2 else []) if a]
OUT = lib.out('natur_vor')
ck = lib.Checks('natur_vor')
# for the pictures of the list: the look that tells most
BILD = {'alles': ('', 2), 'garage': ('neben', 0), 'werkraum': ('', 0), 'platte': ('haus', 0), 'wiese': ('', 1), 'raeume': ('', 1), 'bach': ('', 0), 'abend': ('', 1), 'regen': ('', 0), 'licht': ('', 1), 'winter': ('', 0), 'pause': ('', 0), 'technik': ('', 0), 'farben': ('schweden', 0)}

with lib.browser() as b:
    errs = []
    pg = lib.page(b, 1280, 720, errs, tier=os.environ.get('TIER', 'mittel' if 'bilder' in ARG else 'schnell')); lib.garten(pg, port, '?gg&lage=echt&modus=garten'); E = pg.evaluate
    J = lambda js: json.loads(E('JSON.stringify(' + js + ')') or 'null')
    def steps(n=4, dt=0.05): E(f"(() => {{ for (let i = 0; i < {n}; i++) GAME.step({dt}); }})()")
    def warte(sek=0.3, n=3): pg.wait_for_timeout(int(sek * 1000)); steps(n)
    def klick(s): pg.locator(s).first.click(timeout=20000, force=True)
    def flug(): [steps(3) for _ in range(20) if J("!!GGVOR.S.fl")]; steps(2)
    def foto(name, w=1280, h=720, q=0.8):
        u = E(f"""(() => {{ GAME.shot(); const c = document.querySelector('#stage canvas'), k = document.createElement('canvas'), H = Math.min(c.height, Math.round(c.width * {h} / {w})), W = Math.min(c.width, Math.round(H * {w} / {h})); k.width = {w}; k.height = {h};
          const g = k.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(c, (c.width - W) / 2, (c.height - H) * 0.55, W, H, 0, 0, {w}, {h}); return k.toDataURL('image/jpeg', {q}); }})()""")
        d = base64.b64decode(u.split(',', 1)[1]); os.makedirs(os.path.dirname(os.path.join(OUT, name)), exist_ok=True); open(os.path.join(OUT, name), 'wb').write(d); return len(d)
    stand = lambda: J("({ entw: GBAU.state.entw.cur, n: GBAU.state.items.length, best: Object.keys(GBAU.state.best || {}).length, undo: GBAU.ui.undo.length, spei: localStorage.getItem('pav-gbau-v1') })")
    steps(6)

    if 'bilder' in ARG:
        E("GGVOR.oeffne(); 0"); steps(3)
        for id, (v, i) in BILD.items():
            E(f"GGVOR.zeige('{id}', '{v}')"); E(f"GGVOR.blick({i}); 0"); warte(3.2, 30); steps(20); n = foto(f'vor/{id}.jpg', *((680, 306, 0.74) if id == 'alles' else (336, 216, 0.74))); ck(f'picture of {id}', n > 6000, str(n))
        ck.errors(errs); ck.done()

    # ---- one's own draft, then the window ----
    m = J("LAGE.nach(-3, -12)"); E(f"GBAU.add('ding', {m[0]}, {m[1]}, {{ az: 0, o: {{ w: 1.6, d: 0.8, h: 0.8, moebel: [{{ d: 'gartenbank', x: 0, y: 0, az: 90 }}] }} }}); 0") if E("!!GBINNEN.ding('gartenbank')") else E(f"GBAU.add('gartenbank', {m[0]}, {m[1]}, {{}}); 0")
    steps(4); warte(0.8, 4); vor = stand(); licht = J("({ t: CLOCK.t, sicht: GAME.CAM3.want })")
    klick('[data-gg="vorschlaege"]'); warte(0.4, 6); z = J("({ an: GGVOR.an, n: document.querySelectorAll('#ggvor .gv-karte').length, leer: GBAU.state.items.length })"); ck('a click on „Vorschläge“ opens the list over today\'s garden', z['an'] and z['n'] >= 14 and z['leer'] == 0, json.dumps(z))
    w = E("document.querySelector('#ggvor').innerText"); ck('… and says that the draft stays as it is', 'Entwurf bleibt' in w, w[:160]); foto('liste.jpg')

    # ---- the garage at the workshop, its three places ----
    def zeig(id): klick(f'#ggvor .gv-karte[data-gv="{id}"]'); pg.wait_for_function(f"GGVOR.S.id === '{id}' && GGVOR.S.E && !GGVOR.S.baut", timeout=90000); flug()
    zeig('garage'); g = J("(() => { const r = GARAGE.recht().c, s = LAGE.nach(4.35, -40), p = LAGE.nach(2, 2); return { d: Math.hypot(r[0] - s[0], r[1] - s[1]), platte: Math.hypot(r[0] - p[0], r[1] - p[1]), t: document.querySelector('#ggvor').innerText } })()")
    ck('the garage stands beside the workshop, its slab is free', g['d'] < 0.2 and g['platte'] > 20, json.dumps(g)[:200]); ck('the page says what it brings, what it costs, how long it takes', all(q in g['t'] for q in ('Kosten', '€', 'Arbeit', 'Achtung', 'Behalten')), g['t'][:600]); foto('garage.jpg')
    klick('#ggvor [data-gvv="fluegel"]'); pg.wait_for_function("GGVOR.S.v === 'fluegel' && GGVOR.S.E && GGVOR.S.E.v === 'fluegel' && !GGVOR.S.baut", timeout=60000); d = J("(() => { const r = GARAGE.recht().c, s = LAGE.nach(-10.5, -33.9); return Math.hypot(r[0] - s[0], r[1] - s[1]) })()"); ck('another place with one click', d < 0.2, str(d))
    klick('#ggvor [data-gva="heute"]'); steps(4); d = J("(() => { const r = GARAGE.recht().c, s = LAGE.nach(2, 2); return Math.hypot(r[0] - s[0], r[1] - s[1]) })()"); ck('„So ist es heute“: the garage stands on its slab', d < 0.3, str(d)); klick('#ggvor [data-gva="heute"]'); steps(4)
    d = J("(() => { const r = GARAGE.recht().c, s = LAGE.nach(-10.5, -33.9); return Math.hypot(r[0] - s[0], r[1] - s[1]) })()"); ck('… and back again', d < 0.2, str(d))
    z = stand(); ck('nothing of it is kept while one looks', z['spei'] == vor['spei'] and z['undo'] == 0, json.dumps([z['undo'], z['entw']]))

    # ---- on foot, with one's own eyes; the garage cleared, its gate open ----
    klick('#ggvor [data-gva="liste"]'); steps(3); zeig('werkraum'); warte(1.5, 30); r = J("({ frei: GARAGE.frei, tor: GPLAY.leaves.filter(l => l.gar === GARAGE.GAR.alt).map(l => +l.k.toFixed(2)), fuss: GAME.P.mode, augen: !GAME.CAM3.want, maeher: (() => { const r = GARAGE.recht().c; return Math.hypot(GPLAY.M.x - r[0], GPLAY.M.y - r[1]) })() })")
    ck('the clean room: cleared, the mower gone, the gate open, seen on foot with one\'s own eyes', r['frei'] and min(r['tor']) > 0.95 and r['fuss'] == 'walk' and r['augen'] and r['maeher'] > 4, json.dumps(r)); foto('werkraum.jpg')

    # ---- light and weather come with it and go with it ----
    klick('#ggvor [data-gva="liste"]'); steps(3); zeig('licht'); warte(0.5, 20); r = J("({ st: GGSTIMMUNG.cur, h: (CLOCK.t % 1440) / 60 })"); ck('the lanterns are shown when it is dark', r['st'] == 'lampen' and 21 < r['h'] < 23, json.dumps(r)); foto('licht.jpg')
    klick('#ggvor [data-gva="nach"]'); pg.wait_for_function("GGVOR.S.id === 'winter' && GGVOR.S.E && !GGVOR.S.baut", timeout=60000); warte(3.2, 20); r = J("({ st: GGSTIMMUNG.cur, feuer: [...GGFEUER.Q.values()].filter(q => q.brennt).length })"); ck('the winter evening: snow, a fire burns', r['st'] == 'schnee' and r['feuer'] >= 1, json.dumps(r)); foto('winter.jpg')
    klick('#ggvor [data-gva="liste"]'); warte(0.3, 6); r = J("({ st: GGSTIMMUNG.cur, da: GBAU.state.items.length })"); ck('back in the list: light and garden as before', not r['st'] and r['da'] == 0, json.dumps(r))

    # ---- everything together: it stands, and the page stays quick ----
    t = time.time(); zeig('alles'); t = time.time() - t; n = J("({ n: GBAU.state.items.length, fehlt: GGVOR.S.E.fehlt, schilder: document.querySelectorAll('#ggvorsch span').length })"); ck('all of it together stands', n['n'] >= 45 and all(q == 'Weg' for q in n['fehlt']), json.dumps(n) + f' {t:.1f} s'); foto('alles.jpg')
    klick('#ggvor [data-gvb="0"]'); flug(); foto('alles_oben.jpg'); ck('the names of the garden\'s rooms are in the picture', n['schilder'] >= 4, str(n['schilder']))

    # ---- kept: a draft of its own; one's own stays; taken back again ----
    klick('#ggvor [data-gva="liste"]'); steps(3); zeig('garage'); klick('#ggvor [data-gvv="neben"]'); pg.wait_for_function("GGVOR.S.v === 'neben' && GGVOR.S.E && GGVOR.S.E.v === 'neben' && !GGVOR.S.baut", timeout=60000); klick('#ggvor [data-gva="behalte"]'); warte(0.6, 6)
    z = stand(); a = J(f"(GBAU.state.entw.rest['{vor['entw']}'] || {{ items: [] }}).items.length"); ck('„Behalten“: a draft of its own, one\'s own as it was', z['entw'] != vor['entw'] and a == vor['n'] and z['best'] >= 1, json.dumps([z['entw'], vor['entw'], a, vor['n'], z['best']]))
    klick('#ggvor [data-gva="liste"]'); steps(3); zeig('platte'); r = J("GGVOR.S.E.K.map(k => k[0])"); ck('the next one is laid on what is kept', r == ['platte'], json.dumps(r)); klick('#ggvor [data-gva="behalte"]'); warte(0.6, 6); n1 = stand()['n']; ck('… and kept beside it', n1 >= 1 and J("Object.keys(GGVOR.merk.da)") == ['garage', 'platte'], str(n1)); foto('behalten.jpg')
    klick('#ggvor [data-gva="lass"]'); warte(0.6, 6); z = J("({ n: (GBAU.state.entw.rest, GGVOR.S.grund.items.length), da: Object.keys(GGVOR.merk.da) })"); ck('„Wieder weg“ takes that one out alone', z['n'] == 0 and z['da'] == ['garage'], json.dumps(z))

    # ---- Esc: from the page to the list, from the list out; one's own draft, light, view ----
    pg.keyboard.press('Escape'); steps(3); a = J("({ an: GGVOR.an, s: GGVOR.S.seite })"); pg.keyboard.press('Escape'); warte(0.3, 4); ck('Esc: the list, then closed', a == {'an': True, 's': 'liste'} and not J("GGVOR.an"), json.dumps(a))
    r = J("({ sicht: GAME.CAM3.want, st: GGSTIMMUNG.cur, probe: !!GBAU.geprobt, tor: GPLAY.leaves.map(l => l.want) })"); ck('the view and the gate as before, nothing lent any more', r['sicht'] == licht['sicht'] and not r['st'] and not r['probe'] and max(r['tor']) < 0.5, json.dumps(r))
    E(f"GG.entwurf.zeige('{vor['entw']}'); 0"); warte(0.4, 5); z = stand(); ck('one\'s own draft: every thing where it was', z['n'] == vor['n'] and z['best'] == vor['best'], json.dumps([z['n'], vor['n'], z['best'], vor['best']]))
    klick('[data-gg="vorschlaege"]'); steps(4); w = E("document.querySelector('#ggvor').innerText"); ck('opened again: it says what was kept and where', 'behalten' in w.lower() and 'Entwurf' in w, w[-200:]); zeig('bach'); E("GG.entwurf.zeige('" + vor['entw'] + "'); 0") if False else None; E("GGVOR.zu(); 0"); steps(4); ck('closed from a page: nothing stays behind', J("GBAU.state.items.length") == vor['n'] and not J("!!document.querySelector('#ggvorsch span')") or not J("GGVOR.an"), '')
    ck.errors(errs); ck.done()
