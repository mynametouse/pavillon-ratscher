# v45-aufbau (Falko, 25.12.2026, 13:06: „Und natürlich wollen wir auch hier wieder zuschauen können, wie das Ganze aufgebaut wird. Also wie eine bis mehrere Personen die Werkstatt aufbauen und
# einrichten … Und es muss wirklich jeder Schritt gezeigt werden … Und nichts soll einfach erscheinen oder plötzlich spawnen. Auch nicht die Personen“): the whole building of a workshop as films
# (gg/gg_werkbau.js), one after the other by themselves. People come in at the edge towards the gate or go on from where they are; what lies about stays; no way is blocked; at the end the workshop
# stands there as the planner has it and nothing of the films is left; broken off in the middle, too. Pictures: out/natur_aufbau/*.jpg
#   bash tools/browser_lock.sh python3 viz3/test/run.py --port 9332 --serve natur_aufbau
#   … natur_aufbau:umzug | scheune | ell | giebel | lang     another workshop (scheune without a word)
import sys, os, json, base64
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import lib
port = sys.argv[1]
ARG = [a for a in (sys.argv[2].split(',') if len(sys.argv) > 2 else []) if a]
OUT = lib.out('natur_aufbau')
ck = lib.Checks('natur_aufbau')
FORM = next((a for a in ARG if a in ('umzug', 'scheune', 'ell', 'giebel', 'lang')), 'scheune')

with lib.browser() as b:
    errs = []
    pg = lib.page(b, 1280, 720, errs, tier=os.environ.get('TIER', 'schnell')); lib.garten(pg, port, '?gg&lage=echt&modus=garten&bauphase=0'); E = pg.evaluate
    J = lambda js: json.loads(E('JSON.stringify(' + js + ')') or 'null')
    def steps(n=4, dt=0.05): E(f"(() => {{ for (let i = 0; i < {n}; i++) GAME.step({dt}); }})()")
    def klick(s): pg.locator(s).first.click(timeout=20000, force=True)
    def bauen():
        """V52: the stages are the fold „So wird gebaut“ of the page „Kaufen, bauen“"""
        klick('#ggwb [data-wbk="kaufen"]'); steps(3)
        if E("document.querySelector('#ggwb [data-wbf=\"bauen\"]').getAttribute('aria-expanded')") != 'true': klick('#ggwb [data-wbf="bauen"]'); steps(3)
    def foto(name):
        d = base64.b64decode(E("(() => { GAME.shot(); return document.querySelector('#stage canvas').toDataURL('image/jpeg', 0.8); })()").split(',', 1)[1]); open(os.path.join(OUT, name), 'wb').write(d)
    def warte_auf(js, n=200):
        for _ in range(n):
            if E('!!(' + js + ')'): return True
            pg.wait_for_timeout(50); steps(1)
        return False
    # where the people are, on the site; what of the model is hidden
    E("""window.__leute = () => { const B = GGSCHAU.B; if (!B || !B.D) return []; const a = B.ort.az * Math.PI / 180, c = Math.sin(a), s = Math.cos(a), S = GGSCHBUCH.neuerStand(); GGSCHBUCH.stand(B.P, B.D, B.tn, S);
      return B.P.da.map(w => { const q = S.leute[w]; return [+(B.ort.x + q.x * c - q.y * s).toFixed(2), +(B.ort.y + q.x * s + q.y * c).toFixed(2)]; }); };
    window.__fort = () => { const L = []; GAME.scene.traverse(o => o.userData && o.userData.fort && L.push(o.name || o.userData.haus2 || o.uuid.slice(0, 4))); return L; };
    window.__film = () => GGWBAU.S.filme[GGWBAU.S.k] || {}; 0""")
    steps(6); vorher = J("__fort()")
    E("GGWB.oeffne(); 0"); steps(4); E(f"GGWB.zeige('{FORM}', 'schnell'); 0"); pg.wait_for_function(f"GGWB.S.id === '{FORM}' && GGWB.S.E && !GGWB.S.baut", timeout=120000); steps(6)
    bauen(); ck('„So wird gebaut“ offers to watch all of it, one stage alone, or the quick way through', J("[!!document.querySelector('[data-wba=\"baufilm\"]'), document.querySelectorAll('#ggwb [data-wbz]').length, !!document.querySelector('[data-wba=\"spiel\"]')]") == [True, J("document.querySelectorAll('#ggwb .wb-etappen li').length"), True])
    fertig = J("GBAU.state.items.map(i => i.id).sort()"); weg0 = len(J("__fort()"))  # (the lean-to that is gone in this workshop)
    reihe = J("[...document.querySelectorAll('#ggwb .wb-etappen b')].map(e => e.textContent)")

    # ---- all of it, film after film ----
    klick('#ggwb [data-wba="baufilm"]'); ck('the film begins', warte_auf("GGWBAU.an && GGSCHAU.an")); steps(3)
    ck('a line says which day it is', 'Tag 1' in (E("(document.querySelector('.wb-tag') || {}).innerText || ''")), E("(document.querySelector('.wb-tag') || {}).innerText || ''"))
    L, ende, stufen, geister, rand, naht, tage = [], None, [], [], [], [], []
    while J("GGWBAU.an") and len(L) < 30:
        k = J("GGWBAU.S.k"); f = J("(f => ({ id: f.id, stufe: f.stufe, neu: f.neu !== undefined || GGWBAU.S.k === 0, N: GGSCHAU.B.N, rest: [...GGWBAU.REST.keys()], P: f.P.t.slice(0, 2) }))(__film())"); L.append(f)
        if f['stufe'] not in stufen: stufen.append(f['stufe'])
        w = J("__leute()")
        if f['neu']: rand.append([f['id'], round(min(((x - f['P'][0]) ** 2 + (y - f['P'][1]) ** 2) ** 0.5 for x, y in w), 1)]); tage.append(E("(document.querySelector('.wb-tag') || {}).innerText || ''"))
        elif ende: naht.append([f['id'], round(max(((p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2) ** 0.5 for p, q in zip(w, ende)), 2)])
        for i in range(f['N']):
            E(f"GGSCHAU.B.zu({i}); 0"); g = J("GGSCHAU.B.D.geister")
            if g: geister.append([f['id'], i, g])
        E("GGSCHAU.B.spiel(true); GGSCHAU.B.tf = GGSCHAU.B.D.dauer * 0.5; GGSCHAU.B.springe(); 0"); steps(2); foto(f"{len(L):02d}_{f['id'].replace('werk:', '').replace(':', '_')}.jpg")
        E("GGSCHAU.B.tf = GGSCHAU.B.D.dauer - 0.04; 0"); ende = None
        for _ in range(40):
            v = J("__leute()"); steps(1)
            if not J("GGWBAU.an") or J("GGWBAU.S.k") != k or J("!!(GGSCHAU.B && GGSCHAU.B.fertig)"): ende = v; break
        if J("!!(GGSCHAU.B && GGSCHAU.B.fertig)"): break
    ck('every stage is played, in the order of the list', len(stufen) == len(reihe) and stufen == J("FWB_REIHE = [...document.querySelectorAll('#ggwb .wb-etappen li')].length ? GGWBAU.S.filme.map(f => f.stufe).filter((s, i, A) => A.indexOf(s) === i) : []"), json.dumps([stufen, reihe], ensure_ascii=False))
    ck('nobody appears in the middle: on a new day they come in from the edge', all(d > 4 for _, d in rand) and len(rand) >= 5, json.dumps(rand))
    ck('… and from one film to the next they go on from where they are', len(naht) >= 2 and all(d < 2.2 for _, d in naht), json.dumps(naht))
    ck('no way is blocked, in no step', not geister, json.dumps(geister))
    ck('every new day is said', all('Tag' in t for t in tage), json.dumps(tage, ensure_ascii=False))
    R = {f['id'].split(':', 1)[1]: f['rest'] for f in L}
    ck('what was taken out of the garage and the new base lie there as long as they are needed', any('sockel' in f['rest'] for f in L) and 'inhalt' in R.get('garage:ab', []) and 'inhalt' in R.get('garage:auf', []) and not any('inhalt' in f['rest'] for f in L if f['stufe'] in ('halle', 'einrichten')), json.dumps(R))
    steps(4); foto('99_fertig.jpg'); klick('#ggschau [data-akt="ende"], #ggschau .gg-schau-zu, #ggschau [aria-label*="eenden"]') if E("!!document.querySelector('#ggschau [data-akt=\"ende\"], #ggschau .gg-schau-zu, #ggschau [aria-label*=\"eenden\"]')") else E("GGSCHAU.ende(); 0")
    warte_auf("!GGWBAU.an && !GGWB.S.film", 60); steps(4)
    r = J("({ da: GBAU.state.items.map(i => i.id).sort(), rest: GGWBAU.REST.size, fort: __fort(), tag: !!document.querySelector('.wb-tag'), etappe: GGWB.S.etappe, buehne: GAME.scene.getObjectByName('schau-rollbrett') ? 1 : 0 })")
    ck('at the end the workshop stands there as planned, and nothing of the films is left', r['da'] == fertig and not r['rest'] and len(r['fort']) == weg0 and not r['tag'] and r['etappe'] == -1 and not r['buehne'], json.dumps(r)[:600])

    # ---- one stage alone, broken off in the middle ----
    bauen(); i = J("GGWB.S.E ? [...document.querySelectorAll('#ggwb .wb-etappen b')].findIndex(e => /Garage umsetzen/.test(e.textContent)) : -1")
    klick(f'#ggwb [data-wbz="{i}"]'); ck('one stage can be watched alone', warte_auf("GGWBAU.an && GGSCHAU.an") and J("__film().stufe") == 'garage', json.dumps(J("__film().id || null")))
    E("GGSCHAU.B.zu(1); 0"); steps(6); pg.keyboard.press('Escape'); warte_auf("!GGWBAU.an && !GGWB.S.film", 60); steps(4)
    r = J("({ an: GGSCHAU.an, rest: GGWBAU.REST.size, fort: __fort().length, wb: GGWB.an, zu: document.querySelector('#ggwb').hidden, garage: GARAGE.alt.visible })")
    ck('Esc breaks it off: the garage is whole again, the window is back', not r['an'] and not r['rest'] and r['fort'] <= weg0 and r['wb'] and not r['zu'] and r['garage'], json.dumps(r))
    E("GGWB.zu(); 0"); steps(6); r = J("({ n: GBAU.state.items.length, weg: !!BUILD.werkstatt.weg, fort: __fort() })"); ck('closed: one\'s own garden as it was', r['n'] == 0 and not r['weg'] and len(r['fort']) <= len(vorher), json.dumps(r)[:500])
    ck.errors(errs); ck.done()
