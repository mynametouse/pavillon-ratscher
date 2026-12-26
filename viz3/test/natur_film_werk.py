# natur-film (Falko, 26.12.2026, 11:06: „Wie aufwendig ist es später solche Vorstellungs Videos zu erstellen je fertigen Garten Order Werkstatt und so weiter gibt es eine Möglichkeit das direkt im
# Spiel ohne weitere Credits zu erstellen oder aus automatischen Rundgang mit szenen?“): the film of one's own workshop (gg/gg_rundgang_werk.js). One click in the area „Werkstatt“: the hall in the
# morning, the board's way through it with the people at work, all of it from above, the evening; it speaks; afterwards everything is as it was. The writing of the file itself: natur_erleben:film.
# Pictures: out/natur_film_werk/*.jpg
#   bash tools/browser_lock.sh python3 viz3/test/run.py --port 9351 --serve natur_film_werk
import sys, os, json, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import lib
port = sys.argv[1]
OUT = lib.out('natur_film_werk')
ck = lib.Checks('natur_film_werk')

with lib.browser() as b:
    errs = []
    pg = lib.page(b, 1280, 631, errs, tier='schnell'); lib.garten(pg, port, '?gg&lage=echt&modus=garten'); E = pg.evaluate
    J = lambda js: json.loads(E('JSON.stringify(' + js + ')') or 'null')
    def steps(n=4, dt=0.05): E(f"(() => {{ for (let i = 0; i < {n}; i++) GAME.step({dt}); }})()")
    def bild(name): lib.shot(pg, OUT, name)
    def zeig(id, st): E(f"GGWB.zeige('{id}', '{st}'); 0"); pg.wait_for_function(f"GGWB.S.id === '{id}' && GGWB.S.st === '{st}' && GGWB.S.E && !GGWB.S.baut", timeout=120000); steps(6)
    def da(sek=90):  # the new picture is ready under the held one
        t0 = time.time()
        while time.time() - t0 < sek and E("GGRUNDGANG.S.halt"): steps(2); pg.wait_for_timeout(30)
        return round(time.time() - t0, 1)
    dach = "[...GB3D.LIVE.values()].filter(e => e.it.typ === 'werkschuppen').flatMap(e => e.group.children.filter(m => m.isMesh && m.userData.dachhaut).map(m => m.visible))"
    steps(6); zeig('lang', 'heute'); vor = J("({ m: GAME.P.mode, r: GAME.P.r, n: GBAU.state.items.length, z: Math.floor(CLOCK.t) })")

    # ---- a real click begins it; what it shows ----
    pg.locator('#ggwb [data-wba="rundgang"]').first.click(timeout=30000); pg.wait_for_function("GGRUNDGANG.an", timeout=60000); steps(2); w0 = da()
    F = J("GGRUNDGANG.S.film.map(q => ({ art: q.art, name: q.name, t: q.t, s: (q.saetze || []).map(k => k[0]) }))"); lang = sum(q['t'] for q in F); print('      pictures', json.dumps([q['name'] or q['art'] for q in F], ensure_ascii=False), round(lang, 1), 's', w0, flush=True)
    ck('one click: the film of this hall, a good minute, the way as they work today', J("GGRUNDGANG.name()") == 'Lange Halle' and 55 < lang < 75 and [q['name'] for q in F if q['art'] == 'werk'] == ['Leimen', 'Pressen', 'Der Block', 'Sägen', 'Planschleifen', 'Saftrille', 'Feinschliff', 'Ölen', 'Fertig'] and F[0]['art'] == 'hof' and F[-1]['art'] == 'ende', json.dumps(F, ensure_ascii=False)[:600])
    ck('at first the hall stands there closed, roof, boards and the garage beside it', all(J(dach)) and not J("GGFBLOCK.S.an"), json.dumps(J(dach))); steps(30); bild('a_hof')

    # ---- place after place ----
    rot, lauf, kopf = [], [], []
    for i in range(1, len(F)):
        pg.keyboard.press('ArrowRight'); steps(1); w = da(); steps(16)
        s = J("({ i: GGRUNDGANG.S.i, t: +GGRUNDGANG.S.t.toFixed(2), an: GGFBLOCK.S.an, lauf: GGFBLOCK.S.lauf, bt: GGFBLOCK.S.an ? +GGFBLOCK.S.t.toFixed(2) : null, wo: GGFBLOCK.S.an ? (A => { let r = null; for (const q of A.schritte) if (GGFBLOCK.S.t >= q.t0) r = q.id; return r; })(GGFBLOCK.S.A) : null, zwei: GGFBLOCK.S.an, sicht: +getComputedStyle(document.querySelector('#ggwb')).opacity, leiste: document.querySelector('#ggfblock') && !document.querySelector('#ggfblock').hidden ? +getComputedStyle(document.querySelector('#ggfblock')).opacity : 0 })")
        kopf.append([F[i]['name'], J('GGFBLOCK.S.an ? (GAME.shot(), GAME.step(0.05), GAME.shot(), GAME.step(0.4), GAME.shot(), GGFBLOCK.imBild()) : []')]); s['dach'] = J(dach); lauf.append([F[i]['name'], w, s['wo']]); werk = F[i]['art'] == 'werk'
        if s['i'] != i or s['an'] != werk or (werk and (not s['lauf'] or any(s['dach']))) or s['sicht'] > 0.05 or s['leiste'] > 0.05 or (F[i]['art'] == 'oben' and any(s['dach'])) or (F[i]['art'] == 'ende' and not all(s['dach'])): rot.append([F[i]['name'], s])
        if i in (1, 4, 5, len(F) - 2, len(F) - 1): steps(30); bild(f"b_{i}_{F[i]['art']}")
        if i == 4:
            E("GGRUNDGANG.pause(true); 0"); steps(2); a = J("GGFBLOCK.S.t"); steps(10); c = J("GGFBLOCK.S.t"); E("GGRUNDGANG.pause(false); 0"); steps(10); d = J("GGFBLOCK.S.t"); ck('a pause holds the saw, too, and it goes on where it was', abs(c - a) < 0.02 and d > c + 0.2, json.dumps([a, c, d]))
    print('      ways', json.dumps(lauf, ensure_ascii=False), flush=True)
    ck('every place shows its step with the hall open, no window in the picture; from above without its roof, in the evening closed again', not rot, json.dumps(rot, ensure_ascii=False)[:900])
    ohne = [k for k in kopf if any(v and abs(v[0]) < 0.93 and v[1] > 1.0 for v in k[1])]; print('      heads', json.dumps(kopf, ensure_ascii=False), flush=True); ck('nobody works without his head', not ohne and sum(len(k[1]) for k in kopf) > 8, json.dumps(ohne, ensure_ascii=False))
    ck('… the steps meant', [q[2] for q in lauf[:9]] == ['leim-1', 'pressen', 'heben', 'scheibe-1', 'trommel-o', 'rille', 'g120', 'oelen', 'fertig'], json.dumps([q[2] for q in lauf]))
    ck('what is painted on the garage\'s sheets comes and goes with them: no rust in the air before the oiling table', J("(() => { const v = GARAGE.amBlech; GARAGE.offen(true, true); const o = GARAGE.amBlech; GARAGE.offen(false, false); return [v, o, GARAGE.amBlech]; })()") == [True, False, True])
    ck('no light of the lean-to that has gone lies on the lawn', J("RAUMLICHT.in") != 'werkstatt', str(J("RAUMLICHT.in")))

    # ---- what is said ----
    B = json.loads(E('''(async () => { const F = GGRUNDGANG.S.film, W = GGRUNDGANG.woran(), B = await GGFILMTON.mische(F, Object.assign({ stimme: true }, W)), U = await GGFILMTON.mische(F, Object.assign({ stimme: true, unter: true }, W));
      const laut = (b, a, z) => { const x = b.getChannelData(0).subarray(Math.round(a * 48000), Math.round(z * 48000)); let s = 0; for (const v of x) s += v * v; return Math.sqrt(s / Math.max(1, x.length)); };
      return JSON.stringify({ s: B.duration, plan: B.plan.map(q => [q.id, q.i, +(laut(B, q.t + 0.1, q.t + q.d - 0.1) / Math.max(1e-6, laut(U, q.t + 0.1, q.t + q.d - 0.1))).toFixed(1)]) }); })().catch(e => JSON.stringify({ fehler: String(e) }))''')); print('      sound', json.dumps(B, ensure_ascii=False), flush=True)
    P = B.get('plan') or []; ck('Hans says what one sees, at every sentence at least eight times as loud as all the rest', len(P) >= 11 and P[0][0] == 'werkstatt' and P[-1][0] == 'w-ziel' and all(q[2] > 7.9 for q in P), json.dumps(B, ensure_ascii=False)[:600])

    # ---- the end: to be kept as a file, once more, back ----
    E("GGRUNDGANG.S.t = 7.2; 0"); steps(12); r = J("({ s: GGRUNDGANG.S.schluss, t: document.querySelector('#ggrund .gr-schluss h2').textContent, k: [...document.querySelectorAll('#ggrund .gr-schluss button')].filter(b => b.getClientRects().length).map(b => b.textContent) })"); bild('c_schluss')
    ck('at its end: three ways to keep it, once more, back – no year, no bench to stay on', r['s'] and r['t'] == 'Lange Halle' and r['k'] == ['Noch einmal', 'Zurück', 'mit Stimme', 'nur Musik', 'ohne Ton'], json.dumps(r, ensure_ascii=False))
    E("GGRUNDGANG.ende(false); 0"); steps(12); n = J("({ m: GAME.P.mode, r: GAME.P.r, n: GBAU.state.items.length, z: Math.floor(CLOCK.t) })"); r = J("({ wb: GGWB.an, zu: document.querySelector('#ggwb').hidden, b: GGFBLOCK.S.an, w: BAUMLICHT.BLICK.value.w })") if E("typeof BAUMLICHT") != 'undefined' else J("({ wb: GGWB.an, zu: document.querySelector('#ggwb').hidden, b: GGFBLOCK.S.an, w: 0 })")
    ck('back: the area „Werkstatt“ with its hall, the view and the hour of before', n['m'] == vor['m'] and abs(n['r'] - vor['r']) < 0.5 and n['n'] == vor['n'] and abs(n['z'] - vor['z']) <= 2 and r == {'wb': True, 'zu': False, 'b': False, 'w': 0} and all(J(dach)), json.dumps([vor, n, r]))

    # ---- with the router: it has a picture of its own ----
    # (asked for while the hall is still being put up: the film waits for it)
    E("GGWB.zeige('giebel', 'halb'); GGWB.rundgang(); 0"); pg.wait_for_function("GGRUNDGANG.an", timeout=120000); steps(2); da(); ck('asked for while the hall is still being put up: it begins when that stands', J("GGWB.S.id") == 'giebel' and J("GGRUNDGANG.name()") == 'Halle mit Giebeldach', str(J("[GGWB.S.id, GGRUNDGANG.name()]")))
    # ---- no bough in a house (gg/gg_kronen.js): the garage stands under the cherry tree there ----
    steps(8); r = J("GGKRONEN.L.map(q => q.m.map(v => +v.toFixed(1)))"); g = J("(q => q.c.map(v => +v.toFixed(1)))(GBBEST.rechtecke('garage')[0])"); ck('the garage under the cherry tree is one of the houses the boughs keep out of', len(r) and any(abs(q[0] - g[0]) + abs(q[1] - g[1]) < 0.3 for q in r), json.dumps([r, g]))
    # (the page compares the two pictures itself: how many dots differ, how green they are in each)
    d = J('''(() => { const w = 960, bild = n => { GGKRONEN.RAUM.n.value = n; GAME.shot(); const q = document.querySelector('#stage canvas'), c = document.createElement('canvas'), h = c.height = Math.round(w * q.height / q.width); c.width = w; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(q, 0, 0, w, h); return x.getImageData(0, 0, w, h).data; };
      const n = GGKRONEN.RAUM.n.value, ohne = bild(0), mit = bild(n); let z = 0, a = 0, b = 0; for (let i = 0; i < mit.length; i += 4) if (Math.abs(mit[i] - ohne[i]) + Math.abs(mit[i + 1] - ohne[i + 1]) + Math.abs(mit[i + 2] - ohne[i + 2]) > 60) { z++; a += ohne[i + 1] - ohne[i]; b += mit[i + 1] - mit[i]; } return [z, +(a / Math.max(1, z)).toFixed(1), +(b / Math.max(1, z)).toFixed(1)]; })()''')
    ck('… and without that they grow through its wall: leaves where the sheet shows now', d[0] > 60 and d[1] > d[2] + 2, json.dumps(d))
    L = J("GGRUNDGANG.S.film.map(q => q.art + ':' + q.name)"); k = L.index('fraese:Fräsen') if 'fraese:Fräsen' in L else -1
    ck('with the router it has a picture of its own, no drum', k > 0 and not any('Planschleifen' in q for q in L), json.dumps(L, ensure_ascii=False))
    if k > 0:
        for _ in range(k): pg.keyboard.press('ArrowRight'); steps(1)
        da(); steps(30); r = J("({ f: GGFRAESE.S.an, lauf: GGFRAESE.S.lauf, b: GGFBLOCK.S.an })"); bild('d_fraese'); pg.keyboard.press('ArrowRight'); steps(1); da(); q = J("({ f: GGFRAESE.S.an, b: GGFBLOCK.S.an })"); ck('there it mills, after it the hand goes on', r == {'f': True, 'lauf': True, 'b': False} and q == {'f': False, 'b': True}, json.dumps([r, q]))
    pg.keyboard.press('Escape'); steps(10); ck('Esc ends it wherever it is', not J("GGRUNDGANG.an") and not J("GGFBLOCK.S.an") and not J("GGFRAESE.S.an"))

    # ---- V49: the stage „Ideen“ in the small workshop. There is no hall there, the oiling is in the garage: one saw its wall ----
    zeig('umzug', 'ideen'); E("GGWB.rundgang(); 0"); pg.wait_for_function("GGRUNDGANG.an", timeout=120000); steps(2); L = J("GGRUNDGANG.S.film.map(q => q.name)")
    ck('the ideas have their pictures: the groove round the block before it is sawn, no table saw', L.index('V-Nut') < L.index('Sägen') and 'Feinschliff' in L, json.dumps(L, ensure_ascii=False))
    # (ahead at once, faster than the fade that closes what stood there before)
    for _ in range(L.index('Ölen')): pg.keyboard.press('ArrowRight'); steps(1)
    da(); steps(16); pg.wait_for_timeout(700); steps(4); r = J('''({ s: GGFBLOCK.S.A.schritte.find(q => GGFBLOCK.S.t >= q.t0 && GGFBLOCK.S.t < q.t0 + q.d).id, blech: GARAGE.amBlech, weg: GARAGE.gestellWeg,
      leim: (GBAU.state.items.find(i => 'g:' + i.id === GGFBLOCK.S.halle.K.dinge.leim) || {}).typ, tisch: (GBAU.state.items.find(i => 'g:' + i.id === GGFBLOCK.S.halle.K.dinge['platten+1']) || {}).typ })'''); bild('e_oelen')
    ck('jumped to at once: one looks through the garage at the oiling table, its walls and its frame are off', r['s'].startswith('leisten') and not r['blech'] and r['weg'] > 5, json.dumps(r))
    ck('the glue goes on the gluing table, the panels lie on their own', r['leim'] == 'fert-leimplatz' and r['tisch'] == 'ws-leimtisch', json.dumps(r))
    pg.keyboard.press('Escape'); steps(10); pg.wait_for_timeout(900); steps(6); r = J("[GARAGE.amBlech, GARAGE.gestellWeg, GGWERK.dach]"); ck('… afterwards the garage stands there with walls and frame, the lean-to has its roof', r == [True, 0, False], json.dumps(r))
    ck.errors([e for e in errs if '404' not in e]); ck.done()
