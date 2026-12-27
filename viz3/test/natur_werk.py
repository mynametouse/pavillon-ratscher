# natur-werk (Falko, 25.12.2026, 13:06: „ich glaube, es wäre sinnvoll, wenn es für den Werkstattplan und den Aufbau der Werkstatt und Optimierung der Werkstatt sozusagen extra Bereich gäbe“): the
# area „Werkstatt“ (gg/gg_werkbereich.js). A click on a workshop puts it at the southern edge of one's own garden, the garage beside it as a room, every machine at its place, no tree inside; the plan
# shows the way of the wood; one sees it built stage by stage; the film „Vom Block zum Brett“ plays at its machines and goes through its gates; it is kept with one click and one step back.
# V52: from above with ticks, pushed with the mouse, roofs beside it, the page of one machine, what is to buy, watching from above.
# Pictures: out/natur_werk/*.jpg
#   bash tools/browser_lock.sh python3 viz3/test/run.py --port 9331 --serve natur_werk
#   … natur_werk:bilder     only the pictures of the list (out/natur_werk/werk/<id>.jpg → viz3/extra/natur-werk/dist/werk/)
import sys, os, json, time, base64
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import lib
port = sys.argv[1]
ARG = [a for a in (sys.argv[2].split(',') if len(sys.argv) > 2 else []) if a]
OUT = lib.out('natur_werk')
ck = lib.Checks('natur_werk')
ALLE = ['umzug', 'scheune', 'ell', 'giebel', 'lang']

with lib.browser() as b:
    errs = []
    pg = lib.page(b, 1280, 720, errs, tier=os.environ.get('TIER', 'mittel' if 'bilder' in ARG else 'schnell')); lib.garten(pg, port, '?gg&lage=echt&modus=garten'); E = pg.evaluate
    J = lambda js: json.loads(E('JSON.stringify(' + js + ')') or 'null')
    def steps(n=4, dt=0.05): E(f"(() => {{ for (let i = 0; i < {n}; i++) GAME.step({dt}); }})()")
    def warte(sek=0.3, n=3): pg.wait_for_timeout(int(sek * 1000)); steps(n)
    def klick(s): pg.locator(s).first.click(timeout=20000, force=True)
    def foto(name, w=1280, h=720, q=0.8, nah=1):
        u = E(f"""(() => {{ GAME.shot(); const c = document.querySelector('#stage canvas'), k = document.createElement('canvas'), H = Math.min(c.height, Math.round(c.width * {h} / {w})) * {nah}, W = Math.min(c.width, Math.round(H * {w} / {h})); k.width = {w}; k.height = {h};
          const g = k.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(c, (c.width - W) / 2, (c.height - H) * (0.55 - 0.7 * (1 - {nah})), W, H, 0, 0, {w}, {h}); return k.toDataURL('image/jpeg', {q}); }})()""")
        d = base64.b64decode(u.split(',', 1)[1]); os.makedirs(os.path.dirname(os.path.join(OUT, name)), exist_ok=True); open(os.path.join(OUT, name), 'wb').write(d); return len(d)
    def seite(name): E("GAME.shot(); 0"); pg.screenshot(path=os.path.join(OUT, name), timeout=120000)
    def da(id, st): pg.wait_for_function(f"GGWB.S.id === '{id}' && GGWB.S.st === '{st}' && GGWB.S.E && !GGWB.S.baut", timeout=120000)
    def zeig(id, st='heute'): E(f"GGWB.zeige('{id}', '{st}'); 0"); da(id, st)
    # the draft as it is kept (while something is shown the planner's own state is lent)
    stand = lambda: E("JSON.stringify([(GBAU.geprobt || GBAU.state).items.map(i => [i.typ, +i.x.toFixed(2), +i.y.toFixed(2), +i.az.toFixed(1)]), Object.keys((GBAU.geprobt || GBAU.state).best || {}).sort()])")
    steps(6)

    if 'bilder' in ARG:
        E("GGWB.oeffne(); 0"); steps(3)
        for id in ALLE:
            zeig(id); E("document.querySelector('#ggwb').hidden = true; GGWB.blick(0); 0"); warte(1.6, 40); steps(20); n = foto(f'werk/{id}.jpg', 336, 216, 0.8, 0.68); ck(f'picture of {id}', n > 6000, str(n)); E("document.querySelector('#ggwb').hidden = false; 0")
        ck.errors(errs); ck.done()

    # ---- the three areas on top ----
    m = J("LAGE.nach(-3, -12)"); E(f"GBAU.add('ding', {m[0]}, {m[1]}, {{ az: 0, o: {{ w: 1.6, d: 0.8, h: 0.8, moebel: [{{ d: 'gartenbank', x: 0, y: 0, az: 90 }}] }} }}); 0"); m = J("LAGE.nach(-6, -34.4)"); E(f"GBAU.add('ding', {m[0]}, {m[1]}, {{ az: 0, o: {{ w: 1.6, d: 0.8, h: 0.8, moebel: [{{ d: 'gartenbank', x: 0, y: 0, az: 90 }}] }} }}); 0"); steps(4); warte(0.8, 4); vor = stand(); spei = E("localStorage.getItem('pav-gbau-v1')")
    r = J("[...document.querySelectorAll('#ggtop .gg-ber')].map(b => [b.textContent, b.getAttribute('aria-pressed')])"); ck('on top stand the three areas, one is in the garden', r == [['Garten', 'true'], ['Werkstatt', 'false'], ['Genießen', 'false']], json.dumps(r, ensure_ascii=False))
    klick('#ggtop [data-bereich="werkstatt"]'); warte(0.4, 6)
    for _ in range(60):  # (the bar is drawn anew a moment later; a slow machine takes its time)
        if E("(e => !!e && e.textContent === 'Werkstatt')(document.querySelector('#ggtop .gg-ber.on'))"): break
        warte(0.1, 2)
    r = J("({ an: GGWB.an, n: document.querySelectorAll('#ggwb .gv-karte').length, oben: document.querySelector('#ggtop .gg-ber.on').textContent, t: document.querySelector('#ggwb').innerText })")
    ck('„Werkstatt“ opens with five workshops to choose from', r['an'] and r['n'] == 5 and r['oben'] == 'Werkstatt' and 'von oben' in r['t'], json.dumps([r['n'], r['oben']], ensure_ascii=False)); seite('liste.png')

    # ---- each of them in the garden, one after the other: every machine at its place, whatever was shown before; nothing stands in it ----
    E("""window.__lage = () => { const E = GGWB.S.E, L = GGWB.W.lageVon(E.W, E.st), out = {}, wahr = (k, p) => { const r = GBBEST.rechtecke(k, GBAU.state.best[k] || null)[0], q = LAGE.nach(p[0], p[1]); let d = Math.abs(((r.az - LAGE.az(p[2] + 90)) % 360 + 540) % 360 - 180); return [+Math.hypot(r.c[0] - q[0], r.c[1] - q[1]).toFixed(2), Math.round(180 - d) % 180 === 0 && d > 170 ? 0 : Math.round(180 - d)]; };
      for (const [o, k] of Object.entries(GGWB.W.HEUTE)) if (L[o]) out[o] = wahr(k, L[o]);
      const g = GARAGE.recht().c, h = LAGE.nach(E.W.garage[0], E.W.garage[1]); out.garage = [+Math.hypot(g[0] - h[0], g[1] - h[1]).toFixed(2), 0];
      return { ab: Object.entries(out).filter(q => q[1][0] > 0.06), n: Object.keys(out).length, haus: !!BUILD.werkstatt.weg, frei: GARAGE.frei, um: E.um.length, weg: E.weg, halle: GBAU.state.items.filter(i => i.typ === 'werkschuppen').length }; };
    // the ground plan the film has of it: what it would have to set up anew, which ways are blocked
    window.__film = () => { const st = GGWB.S.st, w = FABLAUF.STUFEN.find(q => q.id === st).wege, A = GGWB.S.E.A, B = Object.assign({}, A.B, { holz: 'raeucher', gravur: st === 'halb' ? 'Ratscher' : '', rille: true, unten: 'schweizer' }), K = GGFHALLE.grundriss(GGFBLOCK.ort(), FVORSCHLAG.geschichte(B, w, { E: Object.assign({}, A, { B }) }), w, { stufe: st, platz: GGFWERK.platz, fraese: true }), zu = [];
      for (let i = 1; i < K.F.length; i++) { const a = K.F[i - 1].ort, c = K.F[i].ort; if (a === c) continue; const q = FHALLE.weg(K.plan, a, c); if (!q || !q.frei) zu.push(a + ' → ' + c); }
      return { neu: K.plan.L.filter(e => !e.fest && e.id !== 'saege').map(e => e.id), zu, n: K.plan.L.length }; }; 0""")
    for id in ALLE:
        klick(f'#ggwb [data-wb="{id}"]') if E("GGWB.S.seite") == 'liste' else zeig(id); da(id, 'heute'); steps(12); r = J("__lage()"); f = J("__film()"); W = J(f"(W => [W.bau.length, !!W.alt])(GGWB.W.finde('{id}'))")
        ck(f'{id}: every machine and the garage at its place, the lean-to {"moved" if W[1] else "gone"}, the garage cleared', not r['ab'] and r['n'] >= 3 and r['haus'] == (not W[1]) and r['frei'] and r['halle'] == W[0], json.dumps(r))
        ck(f'{id}: the film finds every place in it, every way is free', not f['neu'] and not f['zu'] and f['n'] >= 8, json.dumps(f, ensure_ascii=False)); foto(f'{id}.jpg')
        if id == 'umzug': w = E("document.querySelector('#ggwb').innerText"); ck('the page says what it brings, costs and takes, and what is in the way', all(q in w for q in ('Bauen', '€', 'Fläche', 'Im Weg', 'Achtung', 'Von oben einrichten')), w[:900])
        if id == 'lang': r = J("(() => { const [x, y] = GGWB.S.E.um.map(u => [u.x, u.y])[0] || [0, 0], q = LAGE.zurueck(x, y); return { um: GGWB.S.E.um.length, weg: GGWB.S.E.weg, wo: q }; })()"); ck('a bench that stood where the hall comes has stepped aside', r['um'] == 1 and not r['weg'] and not (-12.2 < r['wo'][0] < -0.6 and -38 < r['wo'][1] < -31.5), json.dumps(r))
        if id == 'lang': r = J("GG.hinweise().filter(h => h.lv === 'warn').map(h => h.text)"); ck('the adviser has nothing against the long hall', not r, json.dumps(r, ensure_ascii=False))
        if id == 'umzug': klick('#ggwb [data-wba="liste"]'); steps(3); ck('back in the list: one\'s own garden as it was', J("GBAU.state.items.length") == 2 and not J("!!BUILD.werkstatt.weg") and not J("GARAGE.frei"))
    klick('#ggwb [data-wbk="einrichten"]'); steps(4); klick('#ggwb [data-wbst="halb"]'); da('lang', 'halb'); steps(8); r = J("({ f: GBAU.state.items.filter(i => i.typ === 'fert-fraese').length, t: !!((GBAU.state.best || {})['h:ws-schleifer'] || {}).weg })"); f = J("__film()"); ck('„Mit Fräse“: the router stands in it, the drum sander has gone, every way is free', r == {'f': 1, 't': True} and not f['neu'] and not f['zu'], json.dumps([r, f], ensure_ascii=False)); klick('#ggwb [data-wbst="heute"]'); da('lang', 'heute'); klick('#ggwb [data-wbk="halle"]'); steps(4)
    ck('nothing of all that is kept', E("localStorage.getItem('pav-gbau-v1')") == spei and not J("GG.verlauf && GBAU.ui.undo.length > 1"))

    # ---- today, as a comparison ----
    klick('#ggwb [data-wba="heute"]'); steps(4); a = J("[!!BUILD.werkstatt.weg, GARAGE.recht().c]"); klick('#ggwb [data-wba="heute"]'); steps(4); c = J("[!!BUILD.werkstatt.weg, GARAGE.recht().c]"); ck('„So ist es heute“: lean-to and garage stand where they stand, and back', a[0] is False and c[0] is True and abs(a[1][1] - c[1][1]) > 20, json.dumps([a, c]))

    # ---- V52 (Falko, 27.12.2026, 11:00: „ich möchte die Werkstatt von oben sehen, und zwar mit offenem Dach … mit Häkchen bestimmen, welche Maschinen aktiviert sind … die Maschinen auch umstellen
    # können … mit der echten simulierten Werkstatt von oben“): roof, walls and beams off, a tick for every machine and every knack, the numbers at once ----
    def ruhe(n=120):
        for _ in range(n):
            steps(3)
            if not J("GGWB.S.baut"): return True
        return False
    ziel = lambda: J("[...document.querySelectorAll('#ggwb .we-summe b')].map(b => b.textContent)")
    klick('#ggwb [data-wbk="einrichten"]'); ruhe(); steps(30)
    r = J("({ an: GGWOBEN.S.an, blick: GGWB.S.blick, haken: document.querySelectorAll('#ggwb [data-wean]').length, namen: [...document.querySelectorAll('#ggwbn *')].filter(e => e.children.length === 0 && e.getClientRects().length).map(e => e.textContent).filter(Boolean), dach: [...GB3D.LIVE.values()].filter(e => e.it.typ === 'werkschuppen').flatMap(e => e.group.children.filter(m => m.isMesh && m.userData.dachhaut).map(m => m.visible)) })")
    ck('„Einrichten“: into it from above, the roof off, a name at every machine, a tick for every machine and knack', r['an'] and r['blick'] == 'oben' and r['haken'] >= 24 and len(r['namen']) >= 8 and len(r['dach']) > 0 and not any(r['dach']), json.dumps(r, ensure_ascii=False)[:700]); seite('von_oben.png'); m0 = ziel()
    def haken(id): E(f"document.querySelector('#ggwb [data-wean=\"{id}\"]').scrollIntoView({{ block: 'center' }})"); pg.locator(f'#ggwb [data-wean="{id}"]').click(timeout=20000, force=True); m = ziel(); ok = ruhe(); steps(3); return m, ok
    m1, ok = haken('fraesplatz'); r = J("({ st: GGWB.S.st, an: GGWB.S.E.an.includes('fraesplatz'), da: GBAU.state.items.filter(i => i.typ === 'fert-fraesplatz').length, nass: GGWB.S.E.P.nass, eng: GGWB.S.E.P.stoesst, zu: GGWB.S.E.plan.wege.filter(w => !w.frei).length })")
    ck('a tick: the numbers change at once, a moment later the machine stands in the hall, dry, every way free', ok and m1 != m0 and '€' in m1[2] and r['st'] == 'eigen' and r['an'] and r['da'] == 1 and not r['nass'] and not r['eng'] and not r['zu'], json.dumps([m0, m1, r], ensure_ascii=False))
    # pushed with the mouse, turned with R, one step back with Strg+Z; not into another one
    W = next((k for k in ('bank', 'kreis', 'ende', 'trommel', 'fraesplatz', 'platten') if J(f"!!GGWOBEN.daneben('{k}')")), None); wo = lambda k: J(f"GGWB.S.E.P.L['{k}']")
    def ziehe(von, nach):
        pg.mouse.move(*von); steps(1); pg.mouse.down(); steps(1); pg.mouse.move((von[0] + nach[0]) / 2, (von[1] + nach[1]) / 2); steps(2); pg.mouse.move(*nach); steps(3); g = J("GGWOBEN.S.zug && GGWOBEN.S.zug.grund"); pg.mouse.up(); steps(2); ruhe(); return g
    ck('one of them has room to be pushed', bool(W), str(W))
    if W:
        a = J(f"GGWOBEN.punkt('{W}')"); d = J(f"GGWOBEN.daneben('{W}')"); c = J(f"GGWOBEN.punkt('{W}', {json.dumps(d)})"); p0 = wo(W); ziehe(a, c); p1 = wo(W); ck(f'{W}: pushed with the mouse it stands where it was let go', p1[:2] != p0[:2] and abs(p1[0] - p0[0] - d[0]) < 0.3 and abs(p1[1] - p0[1] - d[1]) < 0.3, json.dumps([p0, d, p1]))
        pg.keyboard.press('r'); steps(2); ruhe(); p2 = wo(W); t = E("(document.getElementById('toast') || {}).innerText || ''"); ck('… it is still chosen: R turns it, or says why not', p2[2] != p1[2] or 'Gedreht passt es hier nicht' in t, json.dumps([p1, p2, t], ensure_ascii=False))
        for _ in range(2 if p2 != p1 else 1): pg.keyboard.press('Control+z'); steps(2); ruhe()
        ck('… Strg+Z: where it was', wo(W) == p0, json.dumps([p0, wo(W)]))
        g = ziehe(J(f"GGWOBEN.punkt('{W}')"), J("GGWOBEN.punkt('saege')")); ck('into another one it does not go: it says why and goes back', bool(g) and wo(W) == p0, json.dumps([g, p0, wo(W)], ensure_ascii=False))
    # more than the hall takes: it says so, and a roof beside it keeps them dry. In the hall with the gable, which is full after a tick or two however its machines stand
    # (the long hall takes nine of them after one has been pushed aside)
    E("GGWB.zeige('giebel', 'fraesplatz'); 0"); da('giebel', 'fraesplatz'); ruhe(); steps(6)
    voll = []
    for id in ('tisch', 'staub', 'gross', 'tauch', 'fraese', 'plattenwagen', 'regal', 'hub', 'walze'):
        if J("GGWB.S.E.P.nass.length") or not J(f"!!document.querySelector('#ggwb [data-wean=\"{id}\"]')"): continue
        if not J(f"GGWB.S.E.an.includes('{id}')"): haken(id); voll.append(id)
    r = J("({ nass: GGWB.S.E.P.nass, t: (document.querySelector('#ggwb .we-warnt') || {}).innerText || '', dach: [...document.querySelectorAll('#ggwb [data-wed]')].map(b => b.dataset.wed), eur: GGWB.S.E.eur.alles })"); ck('it is full: what has no room stands outside, one reads so and is offered a roof', len(r['nass']) > 0 and 'nass' in r['t'] and len(r['dach']) >= 2, json.dumps([voll, r], ensure_ascii=False)); seite('voll.png')
    if r['dach']:
        klick('#ggwb [data-wed="%s"]' % r['dach'][0]); steps(2); ruhe(); q = J("({ nass: GGWB.S.E.P.nass, dach: GGWB.S.E.dach, eur: GGWB.S.E.eur.alles, hallen: GBAU.state.items.filter(i => i.typ === 'werkschuppen').length })"); ck('the roof beside the hall: it stands there, it costs, less gets wet', q['dach'] == r['dach'][:1] and q['hallen'] == 2 and q['eur'][1] > r['eur'][1] and len(q['nass']) < len(r['nass']), json.dumps([r['eur'], q], ensure_ascii=False))
    E("GGWB.zeige('lang', 'eigen'); 0"); da('lang', 'eigen'); ruhe(); steps(6)
    # the page of one machine: what the clamps are, how it is built up, makes to choose from, where to buy, a plan to build it
    klick('#ggwb [data-wei="fraesplatz"]'); steps(4); r = J("(e => ({ svg: e.querySelectorAll('figure svg').length, wahl: e.querySelectorAll('[data-wevr]').length, links: [...e.querySelectorAll('.we-kauf a')].map(a => a.href), t: e.innerText }))(document.querySelector('#ggwb .gg-inhalt'))"); ck('its page: drawings, clamps to choose from, building it up, using it, a plan, where to buy', r['svg'] >= 2 and r['wahl'] >= 6 and len(r['links']) >= 3 and all(u.startswith('https://') for u in r['links']) and all(w in r['t'].upper() for w in ('AUFBAUEN', 'BENUTZEN', 'ACHTEN', 'SELBST BAUEN', 'KAUFEN')), json.dumps([r['svg'], r['wahl'], r['links']])[:600]); seite('fraesplatz.png')
    v = J("[...document.querySelectorAll('#ggwb [data-wevr]')].filter(e => !e.checked).map(e => e.dataset.wevr)")[0]; E(f"document.querySelector('#ggwb [data-wevr=\"{v}\"]').click(); 0"); steps(3); ck('another make is chosen with one click', J(f"document.querySelector('#ggwb [data-wevr=\"{v}\"]').checked"), v); klick('#ggwb header [data-wba="haken"]'); steps(3); ck('… and back to the ticks', J("document.querySelectorAll('#ggwb [data-wean]').length") >= 24)
    # the drawing: the way of the wood, stores, power
    klick('#ggwb [data-wba="zeichnung"]'); steps(8); r = J("({ nr: document.querySelectorAll('#ggwb .fv-nr').length, zeilen: document.querySelectorAll('#ggwb .wb-liste li').length, wege: document.querySelectorAll('#ggwb .fv-weg').length, t: document.querySelector('#ggwb').innerText })"); ck('„Als Zeichnung“: every place with its number and the way of the wood', r['nr'] == r['zeilen'] >= 7 and r['wege'] >= 5 and 'Meter' in r['t'], json.dumps([r['nr'], r['zeilen'], r['wege']])); seite('plan.png')
    klick('#ggwb .wb-liste button'); steps(10); r = J("({ ort: GGWB.S.ort, an: document.querySelectorAll('#ggwb .wb-ort.an').length })"); ck('a click on a place marks it', bool(r['ort']) and r['an'] == 1, json.dumps(r))
    for e, wort in (('lager', 'Werkzeugwand'), ('strom', 'Feuerlöscher')): klick(f'#ggwb [data-wbe="{e}"]'); steps(2); w = E("document.querySelector('#ggwb .wb-liste').innerText"); ck(f'the drawing shows „{e}“ as well', wort in w, w[:300])
    klick('#ggwb header [data-wba="haken"]'); steps(3); klick('#ggwb [data-wbst="heute"]'); da('lang', 'heute'); steps(4)

    # ---- V52: „Kaufen, bauen“: what is still to buy, the hall, built stage by stage, power, all equipments side by side ----
    def falt(k):
        if E(f"document.querySelector('#ggwb [data-wbf=\"{k}\"]').getAttribute('aria-expanded')") != 'true': E(f"document.querySelector('#ggwb [data-wbf=\"{k}\"]').click(); 0"); steps(3)
        return E("document.querySelector('#ggwb .gg-inhalt').innerText")
    klick('#ggwb [data-wbst="schnell"]'); da('lang', 'schnell'); klick('#ggwb [data-wbk="kaufen"]'); steps(4); t = falt('einkauf'); r = J("({ hat: document.querySelectorAll('#ggwb [data-wehat]').length, ziel: !!document.querySelector('#wb-ziel') })"); ck('what is still to buy, each with its price and when it is paid; the boards of a year', r['hat'] >= 6 and r['ziel'] and 'Arbeitstage' in t and 'bezahlt nach' in t, t[:500])
    k0 = ziel()[2]; h = J("document.querySelector('#ggwb [data-wehat]').dataset.wehat"); klick('#ggwb [data-wehat]'); steps(4); ruhe(); k1 = ziel()[2]; ck('„Haben wir“: it is no longer to be bought', k1 != k0 or J(f"GGFKETTE.Z.hat.includes('{h}')"), json.dumps([h, k0, k1], ensure_ascii=False)); E(f"GGFKETTE.habe('{h}', false); GGWB.schritt('kaufen'); 0"); steps(4)
    t = falt('strom'); ck('power: does the sun suffice, with which station, what every machine draws', all(w in t for w in ('Reicht die Sonne?', 'Powerstation', 'kW', 'Blockbandsäge')), t[-900:]); t = falt('halle'); ck('the hall: what it costs, how far the stove reaches', 'Halle' in t and '€' in t and 'Dämmung' in t); falt('vergleich'); ck('all equipments side by side', J("document.querySelectorAll('#ggwb .wb-tafel thead th').length") >= 6); seite('kaufen.png')
    klick('#ggwb [data-wba="einzeln"]'); warte(0.4, 4); r = J("GGFERTIGUNG.zustand().an"); E("document.querySelector('#ggfertigung [data-akt=\"zu\"]').click(); 0"); warte(0.3, 6); da('lang', 'schnell'); ck('„Alle Zahlen im Einzelnen“ opens the sheet, and from there one gets back to what one had chosen', r and not J("GGFERTIGUNG.zustand().an") and J("GGWB.an && !document.querySelector('#ggwb').hidden && GGWB.S.schritt === 'kaufen' && GGWB.S.st === 'schnell'"), json.dumps(r))
    klick('#ggwb [data-wbk="einrichten"]'); steps(2); klick('#ggwb [data-wbst="heute"]'); da('lang', 'heute'); klick('#ggwb [data-wbk="kaufen"]'); steps(3); falt('bauen'); L = []
    for i in range(J("document.querySelectorAll('#ggwb .wb-etappen li').length")): klick(f'#ggwb [data-wbs="{i}"]'); steps(4); L.append(J("({ n: GBAU.state.items.filter(i => i.typ !== 'ding' || !/garten/.test(JSON.stringify(i.o))).length, unter: !BUILD.werkstatt.weg, frei: GARAGE.frei, halle: GBAU.state.items.some(i => i.typ === 'werkschuppen') })"))
    ck('built in seven stages: first the lean-to still stands, then the garage moves, then the hall, at last everything is there', len(L) == 7 and L[0]['unter'] and not L[1]['unter'] and not L[2]['frei'] and L[3]['frei'] and not L[3]['halle'] and L[4]['halle'] and L[6]['n'] > L[4]['n'], json.dumps(L)); foto('bauen.jpg')
    klick('#ggwb [data-wba="spiel"]'); steps(3); a = J("GGWB.S.etappe"); steps(60); c = J("GGWB.S.etappe"); klick('#ggwb [data-wba="spiel"]'); steps(2); ck('„Der Reihe nach zeigen“ goes on by itself and can be stopped', a == 0 and c >= 1 and not J("GGWB.S.spielt"), f'{a} → {c}')

    # ---- V52: watching from above: all of the hall in one picture, minutes and euros count along ----
    klick('#ggwb [data-wbk="zusehen"]'); steps(4); klick('#ggwb [data-wba="oben"]'); pg.wait_for_function("GGFBLOCK.S.an && GGFBLOCK.S.halle", timeout=120000); E("GGFBLOCK.fertig(); 0"); steps(12); E("GGFBLOCK.springe(GGFBLOCK.S.A.d * 0.6); 0"); steps(6); r = J("({ kam: GGFBLOCK.S.kam, konto: (document.querySelector('#ggfkonto') || {}).innerText || '' })"); seite('film_oben.png'); ck('„Von oben zusehen“: the film from above, minutes and euros of a board so far', r['kam'] == 'oben' and all(w in r['konto'] for w in ('min', '€', 'am Ende')), json.dumps(r, ensure_ascii=False))
    E("GGFBLOCK.zu(); 0"); [steps(6) for _ in range(12) if J("GGWB.S.film")]; steps(6); ck('… closed: the page „Zusehen“ is back, from above', J("GGWB.S.schritt") == 'zusehen' and not J("document.querySelector('#ggwb').hidden") and J("GGWB.S.auf"))

    # ---- taken over: one step; the film; one step back ----
    klick('#ggwb [data-wba="nimm"]'); pg.wait_for_function("GGWB.steht() && GGWB.S.E && !GGWB.S.baut", timeout=120000); steps(4); r = J("({ s: GGWB.steht().id, n: (GBAU.geprobt || GBAU.state).items.length, t: document.querySelector('#ggwb footer').innerText })"); ck('„Das ist unsere Werkstatt“: it stands in the draft, one\'s own bench stays', r['s'] == 'lang' and r['n'] > 15 and 'steht im Garten' in r['t'], json.dumps(r, ensure_ascii=False)); genommen = stand()
    klick('#ggwb [data-wba="merke"]'); steps(2); ck('it can be kept under a name', J("GGWB.merk.eigene.length") == 1)
    klick('#ggwb [data-wba="film"]'); pg.wait_for_function("GGFBLOCK.S.an && GGFBLOCK.S.halle", timeout=120000); steps(20); r = J("(K => ({ neu: K.plan.L.filter(e => !e.fest && e.id !== 'saege').length, zu: document.querySelector('#ggwb').hidden, auf: [...GB3D.LIVE.values()].filter(e => e.it.typ === 'werkschuppen').every(e => e.group.children.filter(m => m.isMesh && m.userData.dachhaut).every(m => !m.visible)) }))(GGFBLOCK.S.halle.K)"); ck('the film plays in it: every place is a thing that stands there, the roof is open, the window out of the way', r == {'neu': 0, 'zu': True, 'auf': True}, json.dumps(r)); foto('film.jpg')
    E("GGFBLOCK.zu(); 0"); [steps(6) for _ in range(12) if J("GGWB.S.film")]; ck('the film closed: the window is back', not J("document.querySelector('#ggwb').hidden") and J("GGWB.S.schritt") == 'zusehen')
    klick('#ggtop [data-bereich="garten"]'); steps(6); ck('„Garten“ leads back to the planner, the workshop stands there', not J("GGWB.an") and not J("!!GBAU.geprobt") and stand() == genommen)
    klick('#ggtop [data-gg="undo"]'); warte(0.4, 5); ck('one step back: the garden as it was', stand() == vor, stand()[:200]); klick('#ggtop [data-gg="redo"]'); warte(0.4, 5); ck('… and forward again', stand() == genommen)

    # ---- opened again: it knows what stands there ----
    klick('#ggtop [data-bereich="werkstatt"]'); da('lang', 'heute'); steps(4)
    # V48 (seen on Falko's laptop, 26.12.2026): a tree of his draft stood just before the yard's view, and the panel over half of the film „Vom Block zum Brett“ begun from „Was ist neu?“
    E("GGWB.blick(0); 0"); warte(1.6, 40); a0 = J("GAME.P.az")
    E("""(() => { const W0 = GGRUNDGANG.lies; window.__lies0 = W0; const P = GAME.P, a = P.az * Math.PI / 180, r = P.r * Math.cos(P.el * Math.PI / 180) * 0.6; GGRUNDGANG.lies = () => Object.assign(W0(), { kronen: [{ x: P.tgt[0] + Math.sin(a) * r, y: P.tgt[1] + Math.cos(a) * r, z: 4, rh: 3, rv: 4 }] }); return 0; })()""")
    E("GGWB.blick(0); 0"); warte(1.6, 40); a1 = J("GAME.P.az"); E("GGRUNDGANG.lies = window.__lies0; GGWB.blick(0); 0"); warte(1.6, 40); a2 = J("GAME.P.az"); dreh = lambda a, c: abs((a - c + 540) % 360 - 180)
    ck('„Vom Hof“: a tree in the way, and one looks from beside it; without it as before', 9 < dreh(a1, a0) < 60 and dreh(a2, a0) < 1, json.dumps([a0, a1, a2]))
    haut = "[...GB3D.LIVE.values()].filter(e => e.it.typ === 'werkschuppen').flatMap(e => e.group.children.filter(m => m.isMesh && m.userData.dachhaut).map(m => m.visible))"
    E("GGFERTIGUNG.block({ stufe: 'heute' }); 0"); pg.wait_for_function("GGFBLOCK.S.an && GGFBLOCK.S.halle", timeout=120000); steps(6); r = J("({ v: getComputedStyle(document.querySelector('#ggwb')).visibility, dach: " + haut + " })"); ck('the film has the window to itself and the hall is open, also when it was not begun in the panel', r['v'] == 'hidden' and len(r['dach']) > 0 and not any(r['dach']), json.dumps(r)); E("GGFBLOCK.zu(); 0"); [steps(6) for _ in range(12) if J("GGFBLOCK.S.an")]; r = J(haut); ck('… and closed again after it', len(r) > 0 and all(r), json.dumps(r))

    # ---- one's own state from the list; taken away ----
    if J("GGWB.S.id") != 'lang': zeig('lang')
    steps(2); klick('#ggwb [data-wbk="halle"]'); steps(2); seite('halle.png'); klick('#ggwb .gg-inhalt [data-wba="liste"]'); steps(2); klick('#ggwb [data-wb="eigen:0"]'); pg.wait_for_function("GGWB.S.id === 'eigen:0' && GGWB.S.E && !GGWB.S.baut", timeout=120000); r = J("({ n: GBAU.state.items.length, h: GBAU.state.items.filter(i => i.typ === 'werkschuppen').length })"); ck('one\'s own state shown from the list: the same things', r['h'] == 1 and r['n'] > 15, json.dumps(r))
    zeig('umzug'); klick('#ggwb [data-wba="nimm"]'); pg.wait_for_function("GGWB.steht() && GGWB.steht().id === 'umzug' && GGWB.S.E && !GGWB.S.baut", timeout=120000); steps(4); r = J("(b => ({ s: GGWB.steht().id, haus: !!(b.werkstatt || {}).weg, bank: !!(b['h:ws-bank-hinten'] || {}).weg, halle: (GBAU.geprobt || GBAU.state).items.filter(i => i.typ === 'werkschuppen').length }))((GBAU.geprobt || GBAU.state).best || {})"); ck('another one taken instead: the hall has gone, today\'s lean-to and its benches are there again', r == {'s': 'umzug', 'haus': False, 'bank': False, 'halle': 0}, json.dumps(r))
    klick('#ggwb [data-wba="zurueck"]'); steps(6); r = J("({ s: !!GGWB.steht(), n: (GBAU.geprobt || GBAU.state).items.length, b: Object.keys((GBAU.geprobt || GBAU.state).best || {}).length })"); ck('„Wieder weg“: garden, lean-to and garage of before', r == {'s': False, 'n': 2, 'b': 0}, json.dumps(r))
    pg.keyboard.press('Escape'); steps(4); ck('Esc closes it, one\'s own garden is there', not J("GGWB.an") and stand() == vor)
    klick('#ggtop [data-genuss]'); warte(0.6, 20); ck('„Genießen“ leads into the garden', J("GGGENUSS.an")); E("GGGENUSS.ende(); 0"); steps(10)
    ck.errors(errs); ck.done()
